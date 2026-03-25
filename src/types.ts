export type TranslationStatus = 'pending' | 'translating' | 'completed' | 'failed';

export interface SubtitleChunk {
  id: string;
  sourceText: string;
  translatedText?: string;
  status: TranslationStatus;
  isFinal: boolean;
  timestamp: number;
}

export type TranslationProvider = (
  text: string,
  sourceLang: string,
  targetLang: string
) => Promise<string>;

export interface Language {
  code: string;
  name: string;
}

export const SUPPORTED_LANGUAGES: Language[] = [
  { code: 'en-US', name: 'English (US)' },
  { code: 'es-ES', name: 'Spanish' },
  { code: 'fr-FR', name: 'French' },
  { code: 'de-DE', name: 'German' },
  { code: 'it-IT', name: 'Italian' },
  { code: 'ja-JP', name: 'Japanese' },
  { code: 'ko-KR', name: 'Korean' },
  { code: 'zh-CN', name: 'Chinese (Simplified)' },
];
