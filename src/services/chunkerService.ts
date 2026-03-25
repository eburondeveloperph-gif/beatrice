import { SubtitleChunk } from '../types';

export class SubtitleChunker {
  private wordCount = 0;
  private currentChunk: string = '';
  private onChunkReady: (chunk: Partial<SubtitleChunk>) => void;

  constructor(onChunkReady: (chunk: Partial<SubtitleChunk>) => void) {
    this.onChunkReady = onChunkReady;
  }

  processText(text: string, isFinal: boolean) {
    const words = text.trim().split(/\s+/);
    
    if (isFinal) {
      // If it's final, we flush whatever we have
      this.onChunkReady({
        sourceText: text,
        isFinal: true,
      });
      this.wordCount = 0;
      this.currentChunk = '';
      return;
    }

    // For interim results, we chunk by 4 words
    if (words.length >= 4) {
      const chunkText = words.slice(0, 4).join(' ');
      this.onChunkReady({
        sourceText: chunkText,
        isFinal: false,
      });
      // This is a bit tricky with Web Speech API as it gives full interim text
      // We rely on the App layer to handle the deduplication and buffer management
    }
  }
}
