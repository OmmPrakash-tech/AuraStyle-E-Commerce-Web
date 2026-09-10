import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { useStore } from "../../hooks/useStore";
import { CheckCircle, AlertCircle, Info, X } from "lucide-react";
import { cn } from "../../utils/cn";

export const Toast: React.FC = () => {
  const { toast, dismissToast } = useStore();

  const icons = {
    success: <CheckCircle className="w-5 h-5 text-emerald-500" />,
    error: <AlertCircle className="w-5 h-5 text-rose-500" />,
    info: <Info className="w-5 h-5 text-amber-500" />,
  };

  const bgClasses = {
    success:
      "border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.15)] bg-white/85 dark:bg-neutral-950/85",
    error:
      "border-rose-500/20 shadow-[0_0_20px_rgba(244,63,94,0.15)] bg-white/85 dark:bg-neutral-950/85",
    info: "border-amber-500/20 shadow-[0_0_20px_rgba(245,158,11,0.15)] bg-white/85 dark:bg-neutral-950/85",
  };

  return (
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-[200] sm:max-w-sm pointer-events-none">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 350, damping: 25 }}
            className={cn(
              "pointer-events-auto flex items-center justify-between p-4 rounded-xl border backdrop-blur-xl",
              bgClasses[toast.type],
            )}
            id="toast-notification"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0">{icons[toast.type]}</div>
              <p className="text-sm font-sans font-medium text-neutral-800 dark:text-neutral-100">
                {toast.message}
              </p>
            </div>
            <button
              onClick={dismissToast}
              className="flex-shrink-0 ml-4 p-1 rounded-full text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
