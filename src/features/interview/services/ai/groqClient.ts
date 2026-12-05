import type { StreamCallbacks } from './geminiClient';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

export async function listGroqModels(apiKey: string, signal?: AbortSignal): Promise<string[]> {
  if (!apiKey) throw new Error('Groq API key is missing.');

  const res = await fetch(`${GROQ_BASE_URL}/models`, {
    signal,
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!res.ok) {
    throw new Error(`Groq model discovery failed with HTTP ${res.status}.`);
  }

  const data = (await res.json()) as { data?: { id?: string; active?: boolean }[] };
  const models = Array.isArray(data?.data)
    ? data.data
        .map((model) => (model.active !== false && model.id ? model.id : ''))
        .filter((id): id is string => Boolean(id))
    : [];

  return Array.from(new Set(models));
}

async function getGroqModelCandidates(
  apiKey: string,
  configuredModel?: string,
  signal?: AbortSignal
): Promise<string[]> {
  const candidates: string[] = [];
  if (configuredModel?.trim()) candidates.push(configuredModel.trim());

  try {
    const available = await listGroqModels(apiKey, signal);
    candidates.push(...available);
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    console.warn('[GroqClient] Model discovery failed:', err);
  }

  return Array.from(new Set(candidates)).filter(Boolean);
}

export async function generateGroqJsonText(
  apiKey: string,
  prompt: string,
  configuredModel?: string,
  signal?: AbortSignal
): Promise<string | null> {
  const candidates = await getGroqModelCandidates(apiKey, configuredModel, signal);

  for (const model of candidates) {
    try {
      const res = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) return text;
      } else {
        console.warn(`[GroqClient] Model ${model} unavailable: HTTP ${res.status}`);
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
      console.warn(`[GroqClient] Model ${model} network error:`, err);
    }
  }

  return null;
}

async function processGroqSSE(res: Response, callbacks: StreamCallbacks): Promise<void> {
  const reader = res.body?.getReader();
  if (!reader) throw new Error('Response body reader not available');

  const decoder = new TextDecoder();
  let accumulated = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed === 'data: [DONE]') continue;
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;
      try {
        const data = JSON.parse(jsonStr) as {
          choices?: { delta?: { content?: string } }[];
        };
        const delta = data?.choices?.[0]?.delta?.content || '';
        if (delta) {
          accumulated += delta;
          callbacks.onChunk(delta);
        }
      } catch {
        // Ignore partial JSON frame
      }
    }
  }

  callbacks.onComplete(accumulated);
}

export async function streamGroqChat(
  apiKey: string,
  systemPrompt: string,
  history: { role: string; content: string }[],
  callbacks: StreamCallbacks,
  configuredModel?: string,
  signal?: AbortSignal
): Promise<void> {
  if (!apiKey) throw new Error('Groq API Key is missing. Please add it in Settings.');

  let lastError = 'No available Groq chat model succeeded.';
  const candidates = await getGroqModelCandidates(apiKey, configuredModel, signal);

  for (const model of candidates) {
    try {
      const res = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: systemPrompt }, ...history],
          stream: true,
          temperature: 0.7,
          max_tokens: 350,
        }),
      });

      if (!res.ok) {
        lastError = `Groq model ${model} failed with HTTP ${res.status}`;
        continue;
      }

      await processGroqSSE(res, callbacks);
      return;
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
      lastError = err instanceof Error ? err.message : `Groq model ${model} failed`;
    }
  }

  throw new Error(lastError);
}

export async function testGroqConnection(
  apiKey: string
): Promise<{ ok: boolean; message: string }> {
  if (!apiKey) return { ok: false, message: 'Groq API key is missing.' };
  try {
    const models = await listGroqModels(apiKey);
    if (models.length === 0) return { ok: false, message: 'Groq returned no available models.' };
    return {
      ok: true,
      message: `Connected to Groq successfully! ${models.length} model${models.length === 1 ? '' : 's'} available.`,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Groq connection failed.',
    };
  }
}
