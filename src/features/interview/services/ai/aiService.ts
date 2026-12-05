import type {
  AIProvider,
  ChatMessage,
  InterviewConfig,
  Scorecard,
  TelemetrySummary,
} from '../../../../shared/types/interview';
import type { AppSettings } from '../../../../shared/types/settings';
import type { DSAProblem } from '../../../../shared/types/code';
import { DSA_PROBLEMS } from '../../data/dsaProblems';
import { resolveGeminiApiKey, resolveGroqApiKey } from './keyResolver';
import { buildEvaluationPrompt, buildInterviewerSystemPrompt } from './promptBuilder';
import {
  generateGeminiJsonText,
  streamGeminiChat,
  testGeminiConnection,
  type StreamCallbacks,
} from './geminiClient';
import {
  generateGroqJsonText,
  listGroqModels as fetchGroqModels,
  streamGroqChat,
  testGroqConnection,
} from './groqClient';
import { parseScorecardResponse } from './scorecardParser';

export type { StreamCallbacks };

export class AIService {
  private settings: AppSettings;

  constructor(settings: AppSettings) {
    this.settings = settings;
  }

  public updateSettings(settings: AppSettings): void {
    this.settings = settings;
  }

  public getGeminiApiKey(): string {
    return resolveGeminiApiKey(this.settings);
  }

  public getGroqApiKey(): string {
    return resolveGroqApiKey(this.settings);
  }

  public buildSystemPrompt(config: InterviewConfig): string {
    const selectedProblem: DSAProblem | undefined =
      config.mode === 'coding'
        ? DSA_PROBLEMS.find((p) => p.id === config.dsaProblemId)
        : undefined;

    return buildInterviewerSystemPrompt(
      config,
      this.settings.interviewerPersonality,
      selectedProblem
    );
  }

  public async generateInterviewerResponse(
    config: InterviewConfig,
    messages: ChatMessage[],
    currentCode = '',
    callbacks: StreamCallbacks,
    signal?: AbortSignal
  ): Promise<void> {
    const systemPrompt = this.buildSystemPrompt(config);
    const rawProvider = config?.provider || this.settings.activeProvider;
    const activeProvider: AIProvider = rawProvider === 'groq' ? 'groq' : 'gemini';
    const targetModel =
      config?.model ||
      (activeProvider === 'groq' ? this.settings.groqModel : this.settings.geminiModel);

    const conversation = messages.map((m) => ({
      role: m.role === 'interviewer' ? 'assistant' : m.role === 'candidate' ? 'user' : 'system',
      content: m.content,
    }));

    if (currentCode.trim()) {
      conversation.push({
        role: 'user',
        content: `[Current code in candidate's editor]:\n\`\`\`\n${currentCode.trim()}\n\`\`\``,
      });
    }

    try {
      if (activeProvider === 'gemini') {
        await streamGeminiChat(
          this.getGeminiApiKey(),
          systemPrompt,
          conversation,
          callbacks,
          targetModel,
          signal
        );
      } else {
        await streamGroqChat(
          this.getGroqApiKey(),
          systemPrompt,
          conversation,
          callbacks,
          targetModel,
          signal
        );
      }
    } catch (primaryError: unknown) {
      const error =
        primaryError instanceof Error ? primaryError : new Error(String(primaryError));
      console.warn(`Provider (${activeProvider}) failed:`, error);
      callbacks.onError(error);
    }
  }

  public async generateEvaluationReport(
    config: InterviewConfig,
    messages: ChatMessage[],
    codeSnippet: string | undefined,
    sessionId: string,
    telemetrySummary: TelemetrySummary,
    signal?: AbortSignal
  ): Promise<Scorecard> {
    const prompt = buildEvaluationPrompt(config, messages, codeSnippet);

    try {
      const rawJson = await this.generateText(prompt, signal);
      return parseScorecardResponse(rawJson, sessionId, telemetrySummary);
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') {
        throw new Error('AI evaluation timed out.', { cause: err });
      }
      console.error('Failed to parse AI evaluation report JSON:', err);
      throw new Error('The AI provider returned an invalid evaluation response.', { cause: err });
    }
  }

  public async listGroqModels(apiKey?: string): Promise<string[]> {
    const key = apiKey?.trim() || this.getGroqApiKey();
    return fetchGroqModels(key);
  }

  public async generateText(prompt: string, signal?: AbortSignal): Promise<string> {
    const preferred = this.settings.activeProvider;
    const geminiKey = this.getGeminiApiKey();
    const groqKey = this.getGroqApiKey();

    const tryGemini = async () =>
      geminiKey
        ? generateGeminiJsonText(geminiKey, prompt, this.settings.geminiModel, signal)
        : null;
    const tryGroq = async () =>
      groqKey ? generateGroqJsonText(groqKey, prompt, this.settings.groqModel, signal) : null;

    if (preferred === 'groq') {
      const groqResult = await tryGroq();
      if (groqResult) return groqResult;
      const geminiResult = await tryGemini();
      if (geminiResult) return geminiResult;
    } else {
      const geminiResult = await tryGemini();
      if (geminiResult) return geminiResult;
      const groqResult = await tryGroq();
      if (groqResult) return groqResult;
    }

    throw new Error(
      'No AI provider available to generate evaluation. Please check your Gemini or Groq API keys in Settings.'
    );
  }

  public async testConnection(
    provider: AIProvider = this.settings.activeProvider
  ): Promise<{ ok: boolean; message: string }> {
    if (provider === 'gemini') {
      return testGeminiConnection(this.getGeminiApiKey(), this.settings.geminiModel);
    }
    if (provider === 'groq') {
      return testGroqConnection(this.getGroqApiKey());
    }
    return { ok: false, message: `Unknown provider: ${provider}` };
  }
}
