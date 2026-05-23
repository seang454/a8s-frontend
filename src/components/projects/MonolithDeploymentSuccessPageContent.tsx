"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Copy, Sparkles } from "lucide-react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { selectProjectSetupMonolithBranch, selectProjectSetupMonolithDeploymentResponse } from "@/store/selectors/project-setup-selectors";
import { selectRepoImportSelectedRepository } from "@/store/selectors/repo-import-selectors";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type CopyState = "idle" | "copied";

function ReadonlyField({
  label,
  value,
  monospace = false,
  placeholder = "Unavailable",
  onCopy,
  copyState,
}: {
  label: string;
  value: string | null | undefined;
  monospace?: boolean;
  placeholder?: string;
  onCopy?: () => void;
  copyState?: CopyState;
}) {
  const normalizedValue =
    typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
  const displayedValue = normalizedValue || placeholder;
  const isPlaceholder = !normalizedValue;
  const valueTypography = isPlaceholder
    ? typography.bodySm
    : typography.bodyStrong;

  return (
    <div className="grid gap-2">
      <div
        className="flex items-center gap-2"
        style={{
          minHeight: 88,
          padding: "14px 14px 13px 15px",
          borderRadius: borderRadius.xl,
          border: "1px solid var(--dashboard-border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
        }}
      >
        <div
          style={{
            width: "100%",
            minWidth: 0,
            display: "grid",
            gap: 8,
          }}
        >
          <span
            style={{
              ...typography.caption,
              color: "var(--dashboard-muted)",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            {label}
          </span>
          <div
            style={{
              ...valueTypography,
              minWidth: 0,
              wordBreak: monospace ? "break-all" : "break-word",
              whiteSpace: monospace ? "pre-wrap" : "normal",
              overflowWrap: "anywhere",
              fontFamily: monospace
                ? 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace'
                : valueTypography.fontFamily,
              fontSize: monospace ? 13 : 15,
              lineHeight: monospace ? 1.6 : 1.45,
              color: isPlaceholder
                ? "var(--dashboard-muted)"
                : "var(--dashboard-text)",
            }}
          >
            {displayedValue}
          </div>
        </div>
        {onCopy ? (
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex h-10 w-10 items-center justify-center border-0"
            style={{
              borderRadius: borderRadius.lg,
              background:
                "color-mix(in srgb, var(--dashboard-panel) 92%, transparent)",
              color:
                copyState === "copied"
                  ? "var(--dashboard-accent)"
                  : "var(--dashboard-text)",
              cursor: "pointer",
              flexShrink: 0,
            }}
            aria-label={copyState === "copied" ? "Copied" : `Copy ${label}`}
            title={copyState === "copied" ? "Copied" : `Copy ${label}`}
          >
            {copyState === "copied" ? <Check size={15} /> : <Copy size={15} />}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function MonolithDeploymentSuccessPageContent({
  projectId,
  projectName,
  repositoryName,
}: {
  projectId: string | null;
  projectName: string | null;
  repositoryName: string | null;
}) {
  const deploymentResponse = useAppSelector(selectProjectSetupMonolithDeploymentResponse);
  const selectedRepository = useAppSelector(selectRepoImportSelectedRepository);
  const monolithBranch = useAppSelector(selectProjectSetupMonolithBranch);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const resolvedProjectId = deploymentResponse?.projectId || projectId;
  const resolvedProjectName = deploymentResponse?.name || projectName || "Monolith project";
  const resolvedRepository =
    selectedRepository?.fullName ||
    selectedRepository?.name ||
    repositoryName ||
    "Imported repository";
  const resolvedBranch =
    monolithBranch.trim() || selectedRepository?.defaultBranch?.trim() || "main";

  const handleCopy = async (
    field: string,
    value: string | null | undefined,
  ) => {
    if (!value) {
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((current) => (current === field ? null : current));
      }, 1600);
    } catch {
      // best effort
    }
  };

  return (
    <section
      className="grid w-full"
      style={{
        maxWidth: 920,
        margin: "0 auto",
        minHeight: "calc(100vh - 150px)",
        alignContent: "center",
        padding: "24px 0 40px",
      }}
    >
      <article
        className="grid w-full gap-5 rounded-xl border border-(--dashboard-border)"
        style={{
          maxWidth: 760,
          margin: "0 auto",
          padding: "24px",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 12%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 90%, transparent) 20%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
          alignSelf: "center",
          boxShadow: "0 24px 48px var(--dashboard-shadow)",
        }}
      >
        <div
          className="grid gap-4"
          style={{
            paddingBottom: 18,
            borderBottom: "1px solid var(--dashboard-border-soft)",
          }}
        >
          <div
            className="grid justify-items-center gap-4"
            style={{ textAlign: "center" }}
          >
            <span
              className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-(--dashboard-border)"
              style={{
                width: "fit-content",
                minHeight: 34,
                padding: "0 12px",
                background:
                  "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
                color: "var(--dashboard-accent)",
                ...typography.caption,
              }}
            >
              <Sparkles size={14} />
              Deployment ready
            </span>

            <div
              className="inline-flex items-center justify-center"
              style={{
                width: 58,
                height: 58,
                borderRadius: borderRadius.circle,
                background:
                  "color-mix(in srgb, var(--dashboard-accent-soft) 40%, transparent)",
                border:
                  "1px solid color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-border) 82%)",
                color: "var(--dashboard-accent)",
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              <CheckCircle2 size={24} />
            </div>

            <div className="grid gap-1.5 justify-items-center">
              <h1
                style={{
                  ...typography.subtitle,
                  margin: 0,
                  color: "var(--dashboard-text)",
                  fontSize: "clamp(28px, 3vw, 36px)",
                }}
              >
                Monolith deployment successful
              </h1>
              <p
                style={{
                  ...typography.body,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                  maxWidth: 560,
                }}
              >
                {resolvedProjectName} is now in your deployment flow. Open the project to continue setup and observe future releases.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {[
                  resolvedProjectName,
                  "Monolith",
                  `Branch: ${resolvedBranch}`,
                ].map((item) => (
                  <span
                    key={item}
                    className="inline-flex min-h-8 items-center justify-center"
                    style={{
                      padding: "0 10px",
                      borderRadius: borderRadius.pill,
                      border: "1px solid var(--dashboard-border)",
                      background:
                        "color-mix(in srgb, var(--dashboard-panel) 90%, transparent)",
                      color: "var(--dashboard-text)",
                      ...typography.caption,
                    }}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6">
          <div className="grid gap-1.5">
            <h3
              className="type-caption weight-bold text-(--dashboard-muted-strong) uppercase letter-spacing-widest"
              style={{ fontSize: 11 }}
            >
              Deployment Details
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <ReadonlyField
                label="Project"
                value={resolvedProjectName}
                onCopy={() => handleCopy("project", resolvedProjectName)}
                copyState={copiedField === "project" ? "copied" : "idle"}
              />
              <ReadonlyField
                label="Architecture"
                value="Monolith"
              />
              <ReadonlyField
                label="Repository"
                value={resolvedRepository}
                monospace
                onCopy={() => handleCopy("repository", resolvedRepository)}
                copyState={copiedField === "repository" ? "copied" : "idle"}
              />
              <ReadonlyField
                label="Branch"
                value={resolvedBranch}
                onCopy={() => handleCopy("branch", resolvedBranch)}
                copyState={copiedField === "branch" ? "copied" : "idle"}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 flex-wrap pt-1">
            <Link
              href="/dashboard"
              className="inline-flex min-h-12 items-center justify-center gap-2 no-underline"
              style={{
                padding: "0 18px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                color: "var(--dashboard-text)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                ...typography.button,
                fontWeight: 700,
              }}
            >
              Back to dashboard
            </Link>
            <Link
              href={resolvedProjectId ? `/project/${resolvedProjectId}` : "/dashboard"}
              className="inline-flex min-h-12 items-center justify-center gap-2 no-underline"
              style={{
                padding: "0 18px",
                borderRadius: borderRadius.lg,
                border: "none",
                color: "#fff7ed",
                backgroundImage:
                  "linear-gradient(135deg, var(--primary), var(--secondary))",
                boxShadow: "0 12px 24px rgb(255 106 24 / 0.18)",
                ...typography.button,
                fontWeight: 700,
              }}
            >
              Open project
            </Link>
          </div>
        </div>
      </article>
    </section>
  );
}
