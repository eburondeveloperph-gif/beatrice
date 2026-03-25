import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, AlertCircle } from 'lucide-react';
import { SubtitleChunk } from '../types';

interface SubtitleDisplayProps {
  chunks: SubtitleChunk[];
}

export const SubtitleDisplay: React.FC<SubtitleDisplayProps> = ({ chunks }) => {
  // Keep only the last 3 chunks for readability
  const visibleChunks = chunks.slice(-3);

  return (
    <div className="w-full max-w-md px-6 py-4 flex flex-col gap-6 overflow-hidden">
      <AnimatePresence mode="popLayout">
        {visibleChunks.map((chunk) => (
          <motion.div
            key={chunk.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col gap-2"
          >
            <div className="flex flex-col gap-1">
              <p className={`text-lg font-medium leading-tight ${chunk.isFinal ? 'text-[#5d6d31]' : 'text-[#c1c6b5]'}`}>
                {chunk.sourceText}
              </p>
              
              {chunk.translatedText && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-sm italic text-[#a4b486]"
                >
                  {chunk.translatedText}
                </motion.p>
              )}
            </div>

            {/* Status Indicators */}
            <div className="flex items-center gap-2 h-4">
              {chunk.status === 'translating' && (
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold text-[#b8c69f]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Translating</span>
                </div>
              )}
              
              {chunk.status === 'failed' && (
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold text-red-400">
                  <AlertCircle className="w-3 h-3" />
                  <span>Translation failed</span>
                </div>
              )}

              {chunk.status === 'pending' && !chunk.isFinal && (
                <div className="flex gap-1">
                  <div className="w-1 h-1 bg-[#c1c6b5] rounded-full animate-pulse" />
                  <div className="w-1 h-1 bg-[#c1c6b5] rounded-full animate-pulse [animation-delay:0.2s]" />
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
