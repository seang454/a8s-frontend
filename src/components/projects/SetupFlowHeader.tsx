"use client";

import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type SetupFlowStep = {
  number: number;
  label: string;
};

function StepRail({
  currentStep,
  steps,
}: {
  currentStep: number;
  steps: SetupFlowStep[];
}) {
  return (
    <div
      className="flex w-full flex-wrap items-center justify-center gap-y-3"
      style={{ columnGap: 0 }}
    >
      {steps.map((step, index) => {
        const isComplete = step.number < currentStep;
        const isCurrent = step.number === currentStep;
        const isUpcoming = step.number > currentStep;

        return (
          <div
            key={step.number}
            className="flex items-center"
            style={{ minWidth: "fit-content" }}
          >
            <div
              className="grid gap-2 justify-items-center"
              style={{ minWidth: 82 }}
            >
              <span
                className="inline-flex items-center justify-center"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: borderRadius.circle,
                  border: `1px solid ${
                    isComplete
                      ? "color-mix(in srgb, #10b981 50%, color-mix(in srgb, var(--dashboard-text) 25%, transparent) 50%)"
                      : isCurrent
                        ? "color-mix(in srgb, var(--dashboard-accent) 50%, color-mix(in srgb, var(--dashboard-text) 25%, transparent) 50%)"
                        : "color-mix(in srgb, var(--dashboard-text) 25%, transparent)"
                  }`,
                  background: isComplete
                    ? "color-mix(in srgb, #10b981 12%, transparent)"
                    : isCurrent
                      ? "var(--dashboard-accent-soft)"
                      : "transparent",
                  color: isComplete
                    ? "#10b981"
                    : isCurrent
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-muted)",
                  ...typography.caption,
                  fontWeight: 700,
                }}
              >
                {isComplete ? <Check size={16} /> : step.number}
              </span>
              <span
                style={{
                  ...typography.caption,
                  color: isComplete
                    ? "#10b981"
                    : isCurrent
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-muted)",
                  opacity: isUpcoming ? 0.82 : 1,
                }}
              >
                {step.label}
              </span>
            </div>

            {index < steps.length - 1 ? (
              <span
                aria-hidden="true"
                style={{
                  width: "clamp(30px, 5vw, 60px)",
                  height: 1,
                  background: isComplete
                    ? "color-mix(in srgb, #10b981 72%, transparent)"
                    : step.number < currentStep
                      ? "color-mix(in srgb, var(--dashboard-accent) 72%, transparent)"
                      : "color-mix(in srgb, var(--dashboard-text) 25%, transparent)",
                  display: "block",
                  marginInline: 8,
                }}
              />
            ) : null}
          </div>
        );
      })}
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
  return (
    <div
      className="grid gap-4 pb-3"
      style={{
        borderBottom: "1px solid var(--dashboard-border-soft)",
      }}
    >
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Link
            className="w-9 h-9 inline-flex items-center justify-center no-underline"
            href={backHref}
            aria-label="Back"
            style={{
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
              color: "var(--dashboard-muted-strong)",
              flexShrink: 0,
            }}
          >
            <ArrowLeft size={16} />
          </Link>

          <div className="grid gap-1">
            <h1
              className="type-title m-0"
              style={{
                color: "var(--dashboard-text)",
                fontSize: "clamp(28px, 4vw, 40px)",
                lineHeight: 1.05,
                letterSpacing: "-0.04em",
              }}
            >
              {title}
            </h1>
            <p
              className="type-body-sm m-0"
              style={{ color: "var(--dashboard-muted)" }}
            >
              {description}
            </p>
          </div>
        </div>

        <span
          className="min-h-8.5 inline-flex items-center justify-center gap-2 type-caption weight-bold"
          style={{
            padding: "0 12px",
            borderRadius: borderRadius.lg,
            border:
              "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
            background: "var(--dashboard-accent-soft)",
            color: "var(--dashboard-accent)",
            width: "fit-content",
            lineHeight: 1,
          }}
        >
          Step {currentStep} of {steps.length}
        </span>
      </div>

      <StepRail currentStep={currentStep} steps={steps} />
    </div>
  );
}

export type { SetupFlowStep };
