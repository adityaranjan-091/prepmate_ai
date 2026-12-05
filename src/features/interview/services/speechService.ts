export interface SpeechRecognitionCallbacks {
  onInterimResult: (text: string) => void;
  onFinalResult: (text: string, fillerWords: string[]) => void;
  onError: (error: string) => void;
  onStateChange: (isListening: boolean) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export const COMMON_FILLER_WORDS = [
  'um', 'uh', 'er', 'ah', 'like', 'you know', 'basically', 'actually',
  'literally', 'sort of', 'kind of', 'i mean', 'right',
];

export class SpeechService {
  private recognition: SpeechRecognitionInstance | null = null;
  private isListening = false;
  private synthesis: SpeechSynthesis | null = null;
  private availableVoices: SpeechSynthesisVoice[] = [];
  private voiceListeners = new Set<(voices: SpeechSynthesisVoice[]) => void>();

  constructor() {
    if (typeof window !== 'undefined') {
      const win = window as unknown as {
        SpeechRecognition?: SpeechRecognitionConstructor;
        webkitSpeechRecognition?: SpeechRecognitionConstructor;
      };
      const SpeechRecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechRecognitionCtor) {
        this.recognition = new SpeechRecognitionCtor();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';
      }

      if ('speechSynthesis' in window) {
        this.synthesis = window.speechSynthesis;
        this.loadVoices();
        if (this.synthesis.onvoiceschanged !== undefined) {
          this.synthesis.onvoiceschanged = () => {
            this.loadVoices();
            this.voiceListeners.forEach((cb) => cb(this.availableVoices));
          };
        }
      }
    }
  }

  private loadVoices(): void {
    if (this.synthesis) {
      this.availableVoices = this.synthesis.getVoices();
    }
  }

  public getVoices(): SpeechSynthesisVoice[] {
    if (this.availableVoices.length === 0 && this.synthesis) {
      this.availableVoices = this.synthesis.getVoices();
    }
    return this.availableVoices;
  }

  public subscribeVoices(listener: (voices: SpeechSynthesisVoice[]) => void): () => void {
    this.voiceListeners.add(listener);
    return () => {
      this.voiceListeners.delete(listener);
    };
  }

  public isSTTSupported(): boolean {
    return !!this.recognition;
  }

  public isTTSSupported(): boolean {
    return !!this.synthesis;
  }

  public startListening(callbacks: SpeechRecognitionCallbacks): void {
    if (!this.recognition) {
      callbacks.onError('Speech Recognition is not supported in this environment.');
      return;
    }

    if (this.isListening) return;

    this.isListening = true;
    callbacks.onStateChange(true);

    this.recognition.onresult = (event) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += transcript;
        } else {
          interim += transcript;
        }
      }

      if (interim) callbacks.onInterimResult(interim);
      if (final) {
        const fillers = this.detectFillerWords(final);
        callbacks.onFinalResult(final.trim(), fillers);
      }
    };

    this.recognition.onerror = (event) => {
      console.warn('Speech recognition error:', event.error);
      if (event.error !== 'no-speech') {
        callbacks.onError(event.error);
      }
    };

    this.recognition.onend = () => {
      if (this.isListening && this.recognition) {
        try {
          this.recognition.start();
        } catch (err) {
          console.warn('Speech recognition restart skipped:', err);
        }
      } else {
        callbacks.onStateChange(false);
      }
    };

    try {
      this.recognition.start();
    } catch (err: unknown) {
      this.isListening = false;
      callbacks.onStateChange(false);
      callbacks.onError(err instanceof Error ? err.message : 'Failed to start speech recognition.');
    }
  }

  public stopListening(): void {
    this.isListening = false;
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (err) {
        console.warn('Speech recognition stop notice:', err);
      }
    }
  }

  public speak(
    text: string,
    options: {
      voiceName?: string;
      rate?: number;
      pitch?: number;
      onStart?: () => void;
      onEnd?: () => void;
    } = {}
  ): void {
    if (!this.synthesis) return;

    const cleanText = text
      .replace(/```[\s\S]*?```/g, ' [code snippet omitted] ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[#*_~]/g, '')
      .replace(/\n+/g, ' ')
      .trim();

    if (!cleanText) return;

    this.stopSpeaking();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = options.rate || 1.0;
    utterance.pitch = options.pitch || 1.0;

    const voices = this.getVoices();
    if (options.voiceName) {
      const selectedVoice = voices.find((v) => v.name === options.voiceName);
      if (selectedVoice) utterance.voice = selectedVoice;
    } else {
      const naturalVoice =
        voices.find(
          (v) =>
            v.lang.startsWith('en') &&
            (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Neural'))
        ) || voices.find((v) => v.lang.startsWith('en'));
      if (naturalVoice) utterance.voice = naturalVoice;
    }

    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = () => options.onEnd?.();

    this.synthesis.speak(utterance);
  }

  public stopSpeaking(): void {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
  }

  public detectFillerWords(text: string): string[] {
    const lower = text.toLowerCase();
    const detected: string[] = [];

    for (const filler of COMMON_FILLER_WORDS) {
      const regex = new RegExp(`\\b${filler}\\b`, 'gi');
      const matches = lower.match(regex);
      if (matches) {
        for (let i = 0; i < matches.length; i++) {
          detected.push(filler);
        }
      }
    }
    return detected;
  }
}

export const speechService = new SpeechService();
