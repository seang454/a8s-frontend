"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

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
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="flex relative justify-start max-w-md mx-auto flex-col mt-28">
      {loadingStates.map((loadingState, index) => {
        const distance = Math.abs(index - value);
        const opacity = Math.max(1 - distance * 0.22, 0.12);
        const isCurrent = value === index;
        const isDone = index < value;

        return (
          <motion.div
            key={index}
            className="text-left flex items-center gap-3 mb-4"
            initial={
              prefersReducedMotion
                ? { opacity }
                : { opacity: 0, y: -(value * 36) }
            }
            animate={
              prefersReducedMotion
                ? { opacity }
                : { opacity, y: -(value * 36) }
            }
            transition={{ duration: prefersReducedMotion ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
          >
            <div>
              {index > value && (
                <CheckIcon className="text-[var(--app-text-muted)] opacity-55" />
              )}
              {index <= value && (
                <CheckFilled
                  className={cn(
                    isDone && "text-emerald-500",
                    isCurrent && "text-[var(--primary)] dark:text-[#45d0bd]",
                  )}
                />
              )}
            </div>
            <span
              className={cn(
                "text-sm sm:text-base font-medium transition-colors",
                index > value && "text-[var(--app-text-muted)]",
                isDone && "text-[var(--app-text)] opacity-80",
                isCurrent && "text-[var(--app-text)] font-bold",
              )}
            >
              {loadingState.text}
            </span>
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
              ? "w-full h-full relative flex items-center justify-center overflow-hidden rounded-[18px] a8s-glass-card"
              : "w-full h-full fixed inset-0 z-[100] flex items-center justify-center backdrop-blur-xl bg-slate-900/20 dark:bg-black/55",
            className,
          )}
        >
          <div className="a8s-glass-panel rounded-[26px] px-8 py-6 w-[min(92%,460px)] h-72 relative overflow-hidden">
            <LoaderCore value={currentState} loadingStates={loadingStates} />
            <div
              aria-hidden="true"
              className="pointer-events-none inset-x-0 bottom-0 h-16 absolute bg-gradient-to-t from-[var(--app-background)]/45 to-transparent"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
