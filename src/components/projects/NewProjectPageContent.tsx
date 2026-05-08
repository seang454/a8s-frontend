"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, LoaderCircle } from "lucide-react";
import {
  architectureOptions,
  type ArchitectureId,
} from "@/data/projects/project-architecture";
import { borderRadius } from "@/styles/border";
import { getResponsiveTitleTypography } from "@/styles/typography";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { resetProjectSetupState } from "@/store/slices/project-setup-slice";

export function NewProjectPageContent() {
  const dispatch = useAppDispatch();
  const [architecture, setArchitecture] =
    useState<ArchitectureId>("microservice");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    dispatch(resetProjectSetupState());
  }, [dispatch]);
  const nextStepHref =
    architecture === "monolith"
      ? "/project/new/import?architecture=monolith"
      : `/project/new/setup?architecture=${architecture}`;

  const selectedArchitecture = useMemo(
    () =>
      architectureOptions.find((option) => option.id === architecture) ??
      architectureOptions[1],
    [architecture],
  );

  useEffect(() => {
    router.prefetch(nextStepHref);
  }, [nextStepHref, router]);

  return (
    <section className="grid gap-7 w-full">
      <div
        className="grid gap-4 pb-4.5"
        style={{
          borderBottom: "1px solid var(--dashboard-border-soft)",
        }}
      >
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              className="w-9 h-9 inline-flex items-center justify-center no-underline"
              href="/dashboard"
              aria-label="Back to projects"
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
            <h1
              className="type-title m-0"
              style={{
                color: "var(--dashboard-text)",
                ...getResponsiveTitleTypography(1280, {
                  fontSize: {
                    desktop: "clamp(28px, 4vw, 40px)",
                  },
                  lineHeight: {
                    default: 1.05,
                  },
                  letterSpacing: "-0.04em",
                }),
              }}
            >
              New Project
            </h1>
          </div>

        </div>

        <p
          className="type-body m-0 max-w-190"
          style={{
            color: "var(--dashboard-muted)",
          }}
        >
          Choose the architecture style you want to start with, then continue to
          the next setup screen.
        </p>
      </div>

      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 230px), 1fr))",
        }}
      >
        {architectureOptions.map((option) => {
          const active = option.id === architecture;
          const Icon = option.icon;

          return (
            <button
              className="grid gap-4 text-left cursor-pointer"
              key={option.id}
              type="button"
              onClick={() => {
                setArchitecture(option.id);
              }}
              style={{
                padding: "22px 20px",
                borderRadius: borderRadius.lg,
                border: `1px solid ${
                  active
                    ? "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)"
                    : "var(--dashboard-border)"
                }`,
                background: active
                  ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 78%, var(--dashboard-panel) 22%) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)"
                  : "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
                boxShadow: active
                  ? "0 6px 14px color-mix(in srgb, var(--dashboard-shadow) 52%, transparent)"
                  : "none",
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className="w-14 h-14 grid"
                  style={{
                    placeItems: "center",
                    borderRadius: borderRadius.lg,
                    background: active
                      ? `linear-gradient(135deg, ${option.tone}, var(--secondary))`
                      : "var(--dashboard-panel)",
                    color: active ? "#fff7ed" : option.tone,
                    border: `1px solid ${
                      active
                        ? "color-mix(in srgb, #ffffff 26%, transparent)"
                        : "color-mix(in srgb, var(--dashboard-border) 76%, transparent)"
                    }`,
                    flexShrink: 0,
                  }}
                >
                  <Icon size={24} />
                </span>

                {active ? (
                  <span
                    className="min-h-7 inline-flex items-center justify-center gap-1.5 type-caption weight-bold"
                    style={{
                      padding: "0 10px",
                      borderRadius: borderRadius.lg,
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-accent)",
                      lineHeight: 1,
                    }}
                  >
                    <Check size={12} />
                    Selected
                  </span>
                ) : null}
              </div>

              <div className="grid gap-2">
                <div className="grid gap-1.25">
                  <span
                    className="type-body-strong"
                    style={{
                      color: "var(--dashboard-text)",
                      fontSize: 20,
                    }}
                  >
                    {option.label}
                  </span>
                  <span
                    className="type-caption uppercase"
                    style={{
                      color: active
                        ? "var(--dashboard-accent)"
                        : "var(--dashboard-muted)",
                      letterSpacing: "0.08em",
                    }}
                  >
                    {option.kicker}
                  </span>
                </div>
                <p
                  className="type-body-sm m-0"
                  style={{
                    color: "var(--dashboard-muted-strong)",
                  }}
                >
                  {option.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div
        className="flex items-center justify-between gap-4.5 flex-wrap"
        style={{
          padding: "18px 20px",
          borderRadius: borderRadius.lg,
          border: "1px solid var(--dashboard-border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)",
        }}
      >
        <div className="grid gap-1.5 min-w-0">
          <span
            className="type-caption uppercase"
            style={{
              color: "var(--dashboard-muted)",
              letterSpacing: "0.08em",
            }}
          >
            Selected option
          </span>
          <span
            className="type-body-strong"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 22,
            }}
          >
            {selectedArchitecture.label}
          </span>
          <span
            className="type-body-sm max-w-160"
            style={{
              color: "var(--dashboard-muted-strong)",
            }}
          >
            {selectedArchitecture.highlights.join(" · ")}
          </span>
        </div>

        <button
          className="min-h-11.5 inline-flex items-center justify-center gap-2.5 no-underline cursor-pointer type-button"
          type="button"
          disabled={isPending}
          onClick={() => {
            startTransition(() => {
              router.push(nextStepHref);
            });
          }}
          style={{
            padding: "0 18px",
            borderRadius: borderRadius.lg,
            border: "none",
            color: "#fff7ed",
            backgroundImage:
              "linear-gradient(135deg, var(--primary), var(--secondary))",
            boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
            opacity: isPending ? 0.8 : 1,
          }}
        >
          {isPending ? (
            <>
              <LoaderCircle size={16} className="animate-spin" />
              Routing...
            </>
          ) : (
            <>
              Next
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </div>
    </section>
  );
}
