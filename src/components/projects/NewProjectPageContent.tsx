"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { ArchitectureSupportMatrix } from "@/components/projects/ArchitectureSupportMatrix";
import {
  architectureOptions,
  type ArchitectureId,
} from "@/data/projects/project-architecture";
import { borderRadius } from "@/styles/border";
import { getResponsiveTitleTypography } from "@/styles/typography";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useWorkspaceEntitlements } from "@/hooks/use-workspace-entitlements";
import {
  canUseFeature,
  featureRequiredPlanLabel,
} from "@/lib/workspace-entitlements-client";
import { resetProjectSetupState } from "@/store/slices/project-setup-slice";

export function NewProjectPageContent() {
  const dispatch = useAppDispatch();
  const { data: entitlements } = useWorkspaceEntitlements();
  const [architecture, setArchitecture] =
    useState<ArchitectureId>("microservice");
  const microservicesUnlocked = canUseFeature(entitlements, "MICROSERVICE_ROUTING");

  useEffect(() => {
    dispatch(resetProjectSetupState());
  }, [dispatch]);

  const effectiveArchitecture =
    entitlements && architecture === "microservice" && !microservicesUnlocked
      ? "monolith"
      : architecture;

  const nextStepHref =
    effectiveArchitecture === "monolith"
      ? "/project/new/import?architecture=monolith"
      : `/project/new/setup?architecture=${effectiveArchitecture}`;

  const selectedArchitecture = useMemo(
    () =>
      architectureOptions.find((option) => option.id === effectiveArchitecture) ??
      architectureOptions[1],
    [effectiveArchitecture],
  );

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
            fontSize: 16,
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
          const active = option.id === effectiveArchitecture;
          const locked =
            option.id === "microservice" &&
            entitlements !== null &&
            !microservicesUnlocked;
          const Icon = option.icon;

          return (
            <button
              className="grid gap-4 text-left cursor-pointer"
              key={option.id}
              type="button"
              disabled={locked}
              onClick={() => {
                if (locked) {
                  return;
                }
                setArchitecture(option.id);
              }}
              style={{
                padding: "24px",
                borderRadius: borderRadius.xl,
                border: `1px solid ${
                  active
                    ? "var(--dashboard-accent)"
                    : "var(--dashboard-border)"
                }`,
                background: active
                  ? "color-mix(in srgb, var(--dashboard-accent) 4%, var(--dashboard-panel))"
                  : "var(--dashboard-panel)",
                transition: "all 0.2s ease",
                boxShadow: active
                  ? "0 8px 24px -8px var(--dashboard-shadow)"
                  : "none",
                cursor: locked ? "not-allowed" : "pointer",
                opacity: locked ? 0.58 : 1,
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

                {locked ? (
                  <span
                    className="min-h-6 inline-flex items-center justify-center gap-1.5 type-caption weight-black uppercase tracking-wider"
                    style={{
                      padding: "4px 10px",
                      borderRadius: borderRadius.md,
                      background:
                        "color-mix(in srgb, var(--dashboard-muted) 14%, transparent)",
                      color: "var(--dashboard-muted-strong)",
                      fontSize: 16,
                    }}
                  >
                    {featureRequiredPlanLabel("MICROSERVICE_ROUTING")}
                  </span>
                ) : active ? (
                  <span
                    className="min-h-6 inline-flex items-center justify-center gap-1.5 type-caption weight-black uppercase tracking-wider"
                    style={{
                      padding: "4px 10px",
                      borderRadius: borderRadius.md,
                      background: "#10b981",
                      color: "white",
                      fontSize: 16,
                    }}
                  >
                    <Check size={10} />
                    Active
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
                      fontSize: 16,
                    }}
                  >
                    {option.kicker}
                  </span>
                </div>
                <p
                  className="type-body-sm m-0"
                  style={{
                    color: "var(--dashboard-muted-strong)",
                    fontSize: 16,
                    lineHeight: 1.5,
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
          padding: "24px 28px",
          borderRadius: borderRadius.xl,
          border: "1px solid var(--dashboard-border)",
          background: "var(--dashboard-panel)",
        }}
      >
        <div className="grid gap-1.5 min-w-0">
          <span
            className="type-caption uppercase"
            style={{
              color: "var(--dashboard-muted)",
              letterSpacing: "0.08em",
              fontSize: 16,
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
              fontSize: 16,
            }}
          >
            {selectedArchitecture.highlights.join(" · ")}
          </span>
        </div>

        <Link
          className="min-h-11.5 inline-flex items-center justify-center gap-2.5 no-underline cursor-pointer type-button"
          href={nextStepHref}
          prefetch={false}
          style={{
            padding: "0 18px",
            borderRadius: borderRadius.lg,
            border: "none",
            color: "#fff7ed",
            backgroundImage:
              "linear-gradient(135deg, var(--primary), var(--secondary))",
            boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
          }}
        >
          Next
          <ArrowRight size={16} />
        </Link>
      </div>

      <ArchitectureSupportMatrix architecture={architecture} />
    </section>
  );
}
