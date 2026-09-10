import React from "react";
import { motion } from "motion/react";

export const LoadingSpinner: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center space-y-4 py-16">
      <div className="relative w-16 h-16 flex items-center justify-center">
        {/* Outer luxury breathing ring */}
        <motion.div
          className="absolute inset-0 rounded-full border border-neutral-300 dark:border-neutral-800"
          animate={{
            scale: [1, 1.4, 1],
            opacity: [0.3, 0.8, 0.3],
          }}
          transition={{
            duration: 2.5,
            ease: "easeInOut",
            repeat: Infinity,
          }}
        />

        {/* Middle accent glow ring */}
        <motion.div
          className="absolute w-10 h-10 rounded-full border border-amber-500/30 dark:border-amber-400/20 shadow-[0_0_15px_rgba(245,158,11,0.1)]"
          animate={{
            scale: [1, 0.8, 1],
            opacity: [0.6, 0.2, 0.6],
            rotate: [0, 180, 360],
          }}
          transition={{
            duration: 3,
            ease: "linear",
            repeat: Infinity,
          }}
        />

        {/* Center elegant solid bead */}
        <motion.div
          className="w-3 h-3 rounded-full bg-neutral-900 dark:bg-white"
          animate={{
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: 1.5,
            ease: "easeInOut",
            repeat: Infinity,
          }}
        />
      </div>
      <motion.p
        className="text-xs font-mono tracking-[0.25em] uppercase text-neutral-400 dark:text-neutral-500"
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
      >
        AuraStyle Curating
      </motion.p>
    </div>
  );
};
