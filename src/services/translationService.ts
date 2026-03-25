import { TranslationProvider } from '../types';

/**
 * A simple translation provider that uses a public API or fallback.
 * For this MVP, we'll use a public translation API if available, 
 * or a mock that simulates the "free website strategy" mentioned.
 */
export const googleTranslateWebProvider: TranslationProvider = async (text, sourceLang, targetLang) => {
  try {
    // Using a public free translation API (MyMemory or similar as a proxy for the "free" strategy)
    // Note: In a real production app, Cloud Translation API is preferred.
    const response = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceLang.split('-')[0]}|${targetLang.split('-')[0]}`
    );
    
    if (!response.ok) throw new Error('Translation failed');
    
    const data = await response.json();
    return data.responseData.translatedText || text;
  } catch (error) {
    console.error('Translation error:', error);
    throw error;
  }
};
