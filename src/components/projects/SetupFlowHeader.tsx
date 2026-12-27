"use client";

import Link from "next/link";
import { ArrowLeft, Check, CircleDashed } from "lucide-react";
import { LanguageToggle } from "@/components/dashboard/LanguageToggle";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type SetupFlowStep = {
  number: number;
  label: string;
};

function StepRing({ active = false }: { active?: boolean }) {
  return (
    <span className="relative inline-flex items-center justify-center">
      <CircleDashed
        size={13}
        className={active ? "motion-safe:animate-spin" : undefined}
        aria-hidden="true"
      />
      {active ? (
        <span className="absolute h-1 w-1 rounded-full bg-current" />
      ) : null}
    </span>
  );
}

function ChevronShape({
  isFirst,
  isLast,
  className,
}: {
  isFirst: boolean;
  isLast: boolean;
  className: string;
}) {
  const notch: string = isFirst ? "0px" : "8px";
  const arrow: string = isLast ? "0px" : "8px";

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-0 right-0 -z-10 transition-colors duration-200 ${
        isFirst ? "rounded-l-[8px]" : ""
      } ${isLast ? "rounded-r-[8px]" : ""} ${className}`}
      style={{
        left: isFirst ? "0px" : "-8px",
        clipPath: `polygon(calc(${notch} * 0.26) 0, calc(100% - ${arrow} * 1.29) 0, calc(100% - ${arrow} * 1.04) calc(${arrow} * 0.07), calc(100% - ${arrow} * 0.86) calc(${arrow} * 0.25), calc(100% - ${arrow} * 0.14) calc(50% - ${arrow} * 0.25), calc(100% - ${arrow} * 0.08) 50%, calc(100% - ${arrow} * 0.14) calc(50% + ${arrow} * 0.25), calc(100% - ${arrow} * 0.86) calc(100% - ${arrow} * 0.25), calc(100% - ${arrow} * 1.04) calc(100% - ${arrow} * 0.07), calc(100% - ${arrow} * 1.29) 100%, calc(${notch} * 0.26) 100%, calc(${notch} * 0.13) calc(100% - ${notch} * 0.07), calc(${notch} * 0.13) calc(100% - ${notch} * 0.22), calc(${notch} * 0.86) calc(50% + ${notch} * 0.25), calc(${notch} * 0.92) 50%, calc(${notch} * 0.86) calc(50% - ${notch} * 0.25), calc(${notch} * 0.13) calc(${notch} * 0.22), calc(${notch} * 0.13) calc(${notch} * 0.07))`,
      }}
    />
  );
}

function StepRail({
  currentStep,
  steps,
}: {
  currentStep: number;
  steps: SetupFlowStep[];
}) {
  const { t } = useDashboardI18n();
  return (
    <div className="flex w-full justify-center overflow-x-auto py-0.5 [scrollbar-width:none]">
      <nav
        aria-label={t("Setup steps")}
        className="inline-flex min-w-max items-center gap-1 rounded-full border border-[var(--app-border)] bg-[var(--app-surface-strong)]/70 p-1"
      >
        {steps.map((step, index) => {
          const isComplete = step.number < currentStep;
          const isCurrent = step.number === currentStep;
          const isFirst = index === 0;
          const isLast = index === steps.length - 1;

          return (
            <div
              key={step.number}
              aria-current={isCurrent ? "step" : undefined}
              className={`relative isolate inline-flex h-8 items-center gap-1.5 text-xs font-semibold transition-colors ${
                isFirst ? "pl-3" : "pl-2.5"
              } ${isLast ? "pr-3.5" : "pr-4.5"} ${
                isCurrent
                  ? "text-white"
                  : isComplete
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-muted"
              }`}
            >
              <ChevronShape
                isFirst={isFirst}
                isLast={isLast}
                className={
                  isCurrent
                    ? "bg-primary"
                    : isComplete
                      ? "bg-emerald-500/10 dark:bg-emerald-500/20"
                      : "bg-[var(--app-surface)]/85"
                }
              />

              <span className="inline-flex shrink-0 items-center justify-center">
                {isComplete ? (
                  <Check size={13} strokeWidth={2.75} aria-hidden="true" />
                ) : (
                  <StepRing active={isCurrent} />
                )}
              </span>

              <span className="whitespace-nowrap">{t(step.label)}</span>
              {isComplete ? <span className="sr-only">{t(", completed")}</span> : null}
            </div>
          );
        })}
      </nav>
    </div>
  );
}

export function SetupFlowHeader({
  backHref,
  title,
  description,
  currentStep,
  steps,
}: {
  backHref: string;
  title: string;
  description: string;
  currentStep: number;
  steps: SetupFlowStep[];
}) {
  const { t } = useDashboardI18n();
  return (
    <div
      className="a8s-glass-card grid gap-4 rounded-2xl"
      style={{ padding: "18px 22px" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            className="a8s-btn-glass inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full no-underline"
            href={backHref}
            aria-label={t("Back")}
          >
            <ArrowLeft size={16} />
          </Link>

          <div className="grid gap-0.5">
            <h1
              className="m-0 font-semibold tracking-[-0.025em] text-content"
              style={{
                fontSize: "var(--type-size-title)",
                lineHeight: 1.18,
              }}
            >
              {t(title)}
            </h1>
            <p className="m-0 text-[13px] leading-relaxed text-muted">
              {t(description)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <LanguageToggle id="setup" className="w-[116px]" />
          <span className="inline-flex h-7 w-fit items-center justify-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 text-[11px] font-semibold text-primary">
            {t("Step {0} of {1}", [currentStep, steps.length])}
          </span>
        </div>
      </div>

      <StepRail currentStep={currentStep} steps={steps} />
    </div>
  );
}

export type { SetupFlowStep };
