"use client";

import Link from "next/link";
import { CheckCircle2, FolderKanban, GitBranch, Rocket, Sparkles } from "lucide-react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { selectProjectSetupMonolithBranch, selectProjectSetupMonolithDeploymentResponse } from "@/store/selectors/project-setup-selectors";
import { selectRepoImportSelectedRepository } from "@/store/selectors/repo-import-selectors";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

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

  const resolvedProjectId = deploymentResponse?.projectId || projectId;
  const resolvedProjectName = deploymentResponse?.name || projectName || "Monolith project";
  const resolvedRepository =
    selectedRepository?.fullName ||
    selectedRepository?.name ||
    repositoryName ||
    "Imported repository";
  const resolvedBranch =
    monolithBranch.trim() || selectedRepository?.defaultBranch?.trim() || "main";

  return (
    <section
      className="grid w-full"
      style={{
        maxWidth: 1040,
        margin: "0 auto",
        minHeight: "calc(100vh - 150px)",
        alignContent: "center",
      }}
    >
      <article
        className="grid gap-5 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
        style={{
          padding: "24px",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 98%, white 2%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 100%, transparent) 100%)",
        }}
      >
        <div
          className="grid justify-items-center gap-4 text-center"
          style={{
            paddingBottom: 18,
            borderBottom: "1px solid var(--dashboard-border-soft)",
          }}
        >
          <span
            className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-(--dashboard-border)"
            style={{
              minHeight: 34,
              padding: "0 12px",
              background:
                "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
              color: "var(--dashboard-accent)",
            }}
          >
            <Sparkles size={14} />
            Deployment ready
          </span>

          <span
            className="inline-flex items-center justify-center"
            style={{
              width: 62,
              height: 62,
              borderRadius: borderRadius.circle,
              background: "var(--dashboard-accent-soft)",
              color: "var(--dashboard-accent)",
            }}
          >
            <CheckCircle2 size={28} />
          </span>

          <div className="grid gap-1.5">
            <h1
              style={{
                ...typography.title,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: "clamp(32px, 4vw, 48px)",
              }}
            >
              Monolith deployment successful
            </h1>
            <p
              style={{
                ...typography.body,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {resolvedProjectName} is now in your deployment flow. Open the project to continue setup and observe future releases.
            </p>
          </div>
        </div>

        <div
          className="grid gap-3"
          style={{
            paddingTop: 6,
            borderTop: "1px solid var(--dashboard-border-soft)",
          }}
        >
          <div className="grid gap-1">
            <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
              Deployment summary
            </strong>
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
              A clean handoff from import to deploy has been created for this repository.
            </span>
          </div>

          <div
            className="grid gap-3"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
            }}
          >
            {[
              {
                icon: FolderKanban,
                label: "Project",
                value: resolvedProjectName,
              },
              {
                icon: Rocket,
                label: "Repository",
                value: resolvedRepository,
              },
              {
                icon: GitBranch,
                label: "Branch",
                value: resolvedBranch,
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="grid gap-2 rounded-[var(--radius-lg)] border border-(--dashboard-border)"
                  style={{
                    padding: "12px 14px",
                    background: "color-mix(in srgb, var(--dashboard-panel) 96%, transparent)",
                  }}
                >
                  <span
                    className="inline-flex items-center gap-2"
                    style={{
                      color: "var(--dashboard-muted)",
                      ...typography.caption,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                    }}
                  >
                    <Icon size={14} />
                    {item.label}
                  </span>
                  <strong
                    style={{
                      ...typography.bodyStrong,
                      color: "var(--dashboard-text)",
                      wordBreak: "break-word",
                    }}
                  >
                    {item.value}
                  </strong>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 flex-wrap">
          <Link
            href="/dashboard"
            className="inline-flex min-h-10 items-center justify-center gap-2 no-underline"
            style={{
              padding: "0 14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              ...typography.bodySm,
            }}
          >
            Back to dashboard
          </Link>
          <Link
            href={resolvedProjectId ? `/project/${resolvedProjectId}` : "/dashboard"}
            className="inline-flex min-h-10 items-center justify-center gap-2 no-underline"
            style={{
              padding: "0 16px",
              borderRadius: borderRadius.lg,
              border: "none",
              color: "#fff7ed",
              backgroundImage:
                "linear-gradient(135deg, var(--primary), var(--secondary))",
              boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
              ...typography.bodyStrong,
            }}
          >
            Open project
          </Link>
        </div>
      </article>
    </section>
  );
}
