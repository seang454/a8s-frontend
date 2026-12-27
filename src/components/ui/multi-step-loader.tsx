"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

const CheckIcon = ({ className }: { className?: string }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.6}
      stroke="currentColor"
      className={cn("w-5 h-5 shrink-0", className)}
    >
      <path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
    </svg>
  );
};

const CheckFilled = ({ className }: { className?: string }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={cn("w-5 h-5 shrink-0", className)}
    >
      <path
        fillRule="evenodd"
        d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm13.36-1.814a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l3.75-5.25Z"
        clipRule="evenodd"
      />
    </svg>
  );
};

export type LoadingState = {
  text: string;
};

const LoaderCore = ({
  loadingStates,
  value = 0,
}: {
  loadingStates: LoadingState[];
  value?: number;
}) => {
  const { t } = useDashboardI18n();
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="flex flex-col gap-2 w-full">
      {loadingStates.map((loadingState, index) => {
        const distance = Math.abs(index - value);
        const opacity = Math.max(1 - distance * 0.25, 0.35);
        const isCurrent = value === index;
        const isDone = index < value;

        return (
          <motion.div
            key={index}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors",
              isCurrent && "a8s-glass-subcard",
            )}
            initial={prefersReducedMotion ? { opacity } : { opacity: 0, y: 6 }}
            animate={{ opacity, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div>
              {index > value && (
                <CheckIcon className="text-[var(--app-text-muted)] opacity-55" />
              )}
              {index <= value && (
                <CheckFilled
                  className={cn(
                    isDone && "text-emerald-700 dark:text-emerald-300",
                    isCurrent && "text-[var(--primary)] ",
                  )}
                />
              )}
            </div>
            <span
              className={cn(
                "text-sm font-medium transition-colors flex-1",
                index > value && "text-[var(--app-text-muted)]",
                isDone && "text-[var(--app-text)] opacity-80",
                isCurrent && "text-[var(--app-text)] font-semibold",
              )}
            >
              {t(loadingState.text)}
            </span>
            {isCurrent && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
            )}
          </motion.div>
        );
      })}
    </div>
  );
};

export const MultiStepLoader = ({
  loadingStates,
  loading,
  duration = 1400,
  loop = true,
  contained = false,
  className,
}: {
  loadingStates: LoadingState[];
  loading?: boolean;
  duration?: number;
  loop?: boolean;
  contained?: boolean;
  className?: string;
}) => {
  const { t } = useDashboardI18n();
  const [currentState, setCurrentState] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!loading) {
      setCurrentState(0);
      return;
    }
    const timeout = setTimeout(() => {
      setCurrentState((prevState) =>
        loop
          ? prevState === loadingStates.length - 1
            ? 0
            : prevState + 1
          : Math.min(prevState + 1, loadingStates.length - 1),
      );
    }, duration);

    return () => clearTimeout(timeout);
  }, [currentState, loading, loop, loadingStates.length, duration]);

  const progressPct =
    loadingStates.length > 0
      ? Math.round(((currentState + 1) / loadingStates.length) * 100)
      : 0;

  return (
    <AnimatePresence mode="wait">
      {loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
          className={cn(
            contained
              ? "w-full h-full relative flex items-center justify-center overflow-hidden rounded-2xl a8s-glass-card px-6 py-8"
              : "w-full h-full fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/20 dark:bg-black/55",
            className,
          )}
        >
          <div
            className={cn(
              "w-full max-w-[440px] relative flex flex-col gap-4",
              !contained && "a8s-glass-panel rounded-2xl px-7 py-6",
            )}
          >
            {/* Header + Step Counter */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-semibold text-muted">
                  {t("Loading Workspace")}
                </span>
              </div>
              <span className="text-xs font-mono tabular-nums text-muted">
                {currentState + 1} / {loadingStates.length}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="h-1.5 w-full rounded-full overflow-hidden a8s-glass-tray">
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={{ width: 0 }}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.35, ease: "easeOut" }}
              />
            </div>

            <LoaderCore value={currentState} loadingStates={loadingStates} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
