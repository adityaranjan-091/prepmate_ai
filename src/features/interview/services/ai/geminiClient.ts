export interface StreamCallbacks {
  onChunk: (chunk: string) => void;
  onComplete: (fullText: string) => void;
  onError: (error: Error) => void;
}

export interface GeminiContent {
  role: 'user' | 'model';
  parts: { text: string }[];
}

export const GEMINI_FALLBACK_MODELS = [
  'gemini-1.5-flash',
  'gemini-2.0-flash',
  'gemini-2.5-flash',
  'gemini-1.5-pro',
] as const;

export function getGeminiModelCandidates(preferredModel?: string): string[] {
  const base = (preferredModel || 'gemini-1.5-flash').trim().replace(/^models\//, '');
  return Array.from(new Set([base, ...GEMINI_FALLBACK_MODELS])).filter(Boolean);
}

/**
 * Sanitizes multi-turn history to adhere to Gemini API rules:
 * 1. First turn must have role 'user'
 * 2. Consecutive turns of the same role are merged
 * 3. Last turn must have role 'user'
 */
export function formatGeminiContents(
  conversation: { role: string; content: string }[]
): GeminiContent[] {
  const raw: { role: 'user' | 'model'; text: string }[] = [];

  for (const msg of conversation) {
    const text = msg.content?.trim();
    if (!text) continue;
    const role: 'user' | 'model' =
      msg.role === 'assistant' || msg.role === 'model' || msg.role === 'interviewer'
        ? 'model'
        : 'user';
    raw.push({ role, text });
  }

  if (raw.length === 0) {
    return [{ role: 'user', parts: [{ text: 'Hello! I am ready to begin the interview.' }] }];
  }

  const merged: { role: 'user' | 'model'; text: string }[] = [];

  if (raw[0].role === 'model') {
    merged.push({
      role: 'user',
      text: 'Hello, I am ready for the interview. Please introduce yourself and start with the first question.',
    });
  }

  for (const item of raw) {
    const prev = merged[merged.length - 1];
    if (prev && prev.role === item.role) {
      prev.text += `\n\n${item.text}`;
    } else {
      merged.push({ role: item.role, text: item.text });
    }
  }

  const last = merged[merged.length - 1];
  if (last && last.role === 'model') {
    merged.push({
      role: 'user',
      text: 'Please evaluate my response and ask your next question.',
    });
  }

  return merged.map((m) => ({
    role: m.role,
    parts: [{ text: m.text.trim() || '...' }],
  }));
}

function buildGeminiUrl(model: string, action: 'generateContent' | 'streamGenerateContent'): string {
  const base = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:${action}`;
  return action === 'streamGenerateContent' ? `${base}?alt=sse` : base;
}

function extractGeminiPartsText(payload: unknown): string {
  const candidates = (payload as { candidates?: { content?: { parts?: { text?: string }[] } }[] })
    ?.candidates;
  const parts = candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts.map((p) => p?.text ?? '').join('');
}

async function parseGeminiError(res: Response): Promise<string> {
  const errText = await res.text();
  try {
    const parsed = JSON.parse(errText) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      return `Gemini API (${res.status}): ${parsed.error.message}`;
    }
  } catch {
    // Non-JSON error response
  }
  return `Gemini API Error (${res.status})`;
}

export async function generateGeminiJsonText(
  apiKey: string,
  prompt: string,
  preferredModel?: string,
  signal?: AbortSignal
): Promise<string | null> {
  const models = getGeminiModelCandidates(preferredModel);

  for (const model of models) {
    const url = buildGeminiUrl(model, 'generateContent');
    try {
      const res = await fetch(url, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (res.ok) {
        const text = extractGeminiPartsText(await res.json());
        if (text) return text;
      }

      const retryRes = await fetch(url, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${prompt}\nRespond strictly with valid JSON only.` }],
            },
          ],
          generationConfig: { temperature: 0.2 },
        }),
      });

      if (retryRes.ok) {
        const text = extractGeminiPartsText(await retryRes.json());
        if (text) return text;
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
      console.warn(`Gemini model ${model} generateText error:`, err);
    }
  }

  return null;
}

function parseSseBlock(block: string): string {
  const lines = block.split(/\r?\n/);
  let dataPayload = '';
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('data:')) {
      const content = trimmed.slice(5).trim();
      dataPayload += (dataPayload ? '\n' : '') + content;
    }
  }
  if (!dataPayload || dataPayload === '[DONE]') return '';
  try {
    return extractGeminiPartsText(JSON.parse(dataPayload));
  } catch {
    return '';
  }
}

async function tryStreamGeminiModel(
  modelName: string,
  apiKey: string,
  systemPrompt: string,
  contents: GeminiContent[],
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<boolean> {
  const res = await fetch(buildGeminiUrl(modelName, 'streamGenerateContent'), {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 600,
      },
    }),
  });

  if (!res.ok) {
    throw new Error(await parseGeminiError(res));
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error('Response stream reader not available');

  const decoder = new TextDecoder('utf-8');
  let accumulated = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const eventBlocks = buffer.split(/\r?\n\r?\n/);
    buffer = eventBlocks.pop() || '';

    for (const block of eventBlocks) {
      const text = parseSseBlock(block);
      if (text) {
        accumulated += text;
        callbacks.onChunk(text);
      }
    }
  }

  if (buffer.trim()) {
    const text = parseSseBlock(buffer);
    if (text) {
      accumulated += text;
      callbacks.onChunk(text);
    }
  }

  if (accumulated.trim()) {
    callbacks.onComplete(accumulated);
    return true;
  }

  const directRes = await fetch(buildGeminiUrl(modelName, 'generateContent'), {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 600,
      },
    }),
  });

  if (directRes.ok) {
    const directText = extractGeminiPartsText(await directRes.json());
    if (directText.trim()) {
      callbacks.onChunk(directText);
      callbacks.onComplete(directText);
      return true;
    }
  }

  return false;
}

export async function streamGeminiChat(
  apiKey: string,
  systemPrompt: string,
  history: { role: string; content: string }[],
  callbacks: StreamCallbacks,
  requestedModel?: string,
  signal?: AbortSignal
): Promise<void> {
  if (!apiKey) {
    throw new Error(
      'Google Gemini API Key is missing. Please click Settings (gear icon in the top right) to enter your Gemini API key.'
    );
  }

  const modelsToTry = getGeminiModelCandidates(requestedModel);
  const contents = formatGeminiContents(history);
  let lastError: Error | null = null;

  for (const modelName of modelsToTry) {
    try {
      const success = await tryStreamGeminiModel(
        modelName,
        apiKey,
        systemPrompt,
        contents,
        callbacks,
        signal
      );
      if (success) return;
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') throw err;
      const error = err instanceof Error ? err : new Error(String(err));
      lastError = error;
      console.warn(`Gemini model ${modelName} failed:`, error.message);

      const lower = error.message.toLowerCase();
      if (lower.includes('api key') || lower.includes('unauthenticated')) {
        throw error;
      }
      if (error.message.includes('404') || lower.includes('not found')) {
        continue;
      }
      if (error.message.includes('429') || lower.includes('quota') || lower.includes('exhausted')) {
        throw new Error(
          'Gemini API rate limit or quota exceeded (HTTP 429). Please wait a moment or try another model in Settings.',
          { cause: err }
        );
      }
    }
  }

  if (lastError) throw lastError;
  throw new Error(
    'Failed to generate response from Google Gemini. Please check your API key and connection in Settings.'
  );
}

export async function testGeminiConnection(
  apiKey: string,
  preferredModel?: string
): Promise<{ ok: boolean; message: string }> {
  if (!apiKey) {
    return {
      ok: false,
      message: 'Google Gemini API key is missing. Please enter your API key in Settings.',
    };
  }

  const modelsToTry = getGeminiModelCandidates(preferredModel);
  let lastError = '';

  for (const model of modelsToTry) {
    try {
      const res = await fetch(buildGeminiUrl(model, 'generateContent'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Respond with OK.' }] }],
        }),
      });

      if (res.ok) {
        return {
          ok: true,
          message: `Connected to Google Gemini (${model}) successfully!`,
        };
      }

      lastError = await parseGeminiError(res);
      const lower = lastError.toLowerCase();
      if (res.status === 400 && (lower.includes('api key') || lower.includes('invalid'))) {
        return { ok: false, message: `Invalid API Key: ${lastError}` };
      }
    } catch (err: unknown) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  return { ok: false, message: `Gemini Error: ${lastError}` };
}
