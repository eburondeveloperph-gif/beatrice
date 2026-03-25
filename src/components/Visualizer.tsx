import React from 'react';
import { motion } from 'motion/react';

interface VisualizerProps {
  isListening: boolean;
  volume?: number;
}

export const Visualizer: React.FC<VisualizerProps> = ({ isListening, volume = 0 }) => {
  const scale = isListening ? 1 + volume * 0.5 : 1;
  const opacity = isListening ? 0.8 + volume * 0.2 : 1;

  return (
    <div className="relative flex items-center justify-center w-[340px] h-[340px]">
      {/* Outer faint ring */}
      <div className="absolute w-full h-full border border-[#eeeeee] rounded-full" />
      
      {/* Pulse rings when listening */}
      {isListening && (
        <>
          <motion.div
            animate={{ 
              scale: [1, 1.5 + volume * 0.5], 
              opacity: [0.3, 0] 
            }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
            className="absolute w-1/2 h-1/2 border-2 border-[#b8c69f] rounded-full"
          />
          <motion.div
            animate={{ 
              scale: [1, 1.8 + volume * 0.8], 
              opacity: [0.2, 0] 
            }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut", delay: 0.4 }}
            className="absolute w-1/2 h-1/2 border border-[#b8c69f] rounded-full"
          />
        </>
      )}

      {/* Main sage circle */}
      <motion.div
        animate={{
          scale: scale,
          opacity: opacity,
        }}
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 20
        }}
        className="relative w-[48%] h-[48%] bg-gradient-to-b from-[#b8c69f] to-[#a4b486] rounded-full z-10 shadow-lg flex items-center justify-center"
      >
        <div className="w-4 h-4 bg-white/20 rounded-full blur-sm" />
        
        {/* Inner dynamic core */}
        {isListening && (
          <motion.div 
            animate={{ scale: 1 + volume * 0.3 }}
            className="absolute inset-4 border border-white/30 rounded-full"
          />
        )}
      </motion.div>
    </div>
  );
};
