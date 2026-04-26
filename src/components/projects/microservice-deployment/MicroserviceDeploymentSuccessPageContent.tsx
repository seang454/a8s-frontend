"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  FolderKanban,
  LayoutDashboard,
  Rocket,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type MicroserviceDeploymentSuccessPageContentProps = {
  projectId: string | null;
  projectName: string | null;
  repositoryName: string | null;
};

function buildSummaryItems(projectName: string, repositoryName: string) {
  return [
    {
      icon: FolderKanban,
      label: "Project",
      value: projectName,
      tone: "var(--dashboard-text)",
    },
    {
      icon: Boxes,
      label: "Architecture",
      value: "Microservices",
      tone: "var(--dashboard-text)",
    },
    {
      icon: Rocket,
      label: "Source",
      value: repositoryName,
      tone: "var(--dashboard-text)",
    },
    {
      icon: ShieldCheck,
      label: "Status",
      value: "Ready",
      tone: "#45d0bd",
    },
  ];
}

export function MicroserviceDeploymentSuccessPageContent({
  projectId,
  projectName,
  repositoryName,
}: MicroserviceDeploymentSuccessPageContentProps) {
  const resolvedProjectId = projectId;
  const resolvedProjectName = projectName?.trim() || "Microservice workspace";
  const resolvedRepository =
    repositoryName?.trim() || "Workspace repositories";
  const summaryItems = buildSummaryItems(
    resolvedProjectName,
    resolvedRepository,
  );

  return (
    <section
      className="grid w-full"
      style={{
        maxWidth: 1080,
        margin: "0 auto",
        minHeight: "calc(100vh - 150px)",
        alignContent: "center",
      }}
    >
      <article
        className="grid gap-6 rounded-xl border border-(--dashboard-border)"
        style={{
          padding: "28px",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 100%, transparent) 100%)",
          boxShadow:
            "0 18px 40px color-mix(in srgb, var(--dashboard-shadow, #020617) 12%, transparent)",
        }}
      >
        <div
          className="grid gap-5 rounded-xl border border-(--dashboard-border)"
          style={{
            padding: "24px",
            background:
              "radial-gradient(circle at top, color-mix(in srgb, var(--dashboard-accent-soft) 86%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 62%)",
          }}
        >
          <div className="grid justify-items-center gap-4 text-center">
            <span
              className="inline-flex items-center justify-center gap-2 rounded-(--radius-pill) border border-(--dashboard-border)"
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
                width: 68,
                height: 68,
                borderRadius: borderRadius.circle,
                background: "var(--dashboard-accent-soft)",
                color: "var(--dashboard-accent)",
                boxShadow:
                  "0 12px 28px color-mix(in srgb, var(--dashboard-accent) 20%, transparent)",
              }}
            >
              <CheckCircle2 size={30} />
            </span>

            <div className="grid gap-2">
              <h1
                style={{
                  ...typography.title,
                  margin: 0,
                  color: "var(--dashboard-text)",
                  fontSize: "clamp(34px, 4vw, 50px)",
                }}
              >
                {resolvedProjectName} is live
              </h1>
              <p
                style={{
                  ...typography.body,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                  maxWidth: 720,
                }}
              >
                The platform finished the deployment flow and the workspace is
                reporting ready services. You can open the project for runtime
                details, service health, and follow-up operations.
              </p>
            </div>
          </div>

          <div
            className="grid gap-3"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
            }}
          >
            {summaryItems.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="grid gap-2 rounded-lg border border-(--dashboard-border)"
                  style={{
                    padding: "14px 16px",
                    background:
                      "color-mix(in srgb, var(--dashboard-panel) 96%, transparent)",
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
                      color: item.tone,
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

        <div
          className="grid gap-4"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
          }}
        >
          <div
            className="grid gap-3 rounded-xl border border-(--dashboard-border)"
            style={{
              padding: "18px",
              background:
                "color-mix(in srgb, var(--dashboard-panel) 97%, transparent)",
            }}
          >
            <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
              What you can do now
            </strong>
            {[
              "Open the project to review service readiness, endpoints, and deployment history.",
              "Use the dashboard to jump back into your workspace and start the next deployment.",
              "Keep the project page as the source of truth for any later runtime changes.",
            ].map((item) => (
              <div
                key={item}
                className="flex items-start gap-3"
                style={{ color: "var(--dashboard-muted)" }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 8,
                    height: 8,
                    marginTop: 8,
                    borderRadius: borderRadius.circle,
                    background: "var(--dashboard-accent)",
                    flexShrink: 0,
                  }}
                />
                <span style={{ ...typography.bodySm }}>{item}</span>
              </div>
            ))}
          </div>

          <div
            className="grid gap-3 rounded-xl border border-(--dashboard-border)"
            style={{
              padding: "18px",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
            }}
          >
            <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
              Deployment handoff
            </strong>
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
              This page appears after the workspace reports ready services, so it
              represents a real ready state rather than only build completion.
            </span>
            <div
              className="rounded-lg border border-(--dashboard-border)"
              style={{
                padding: "12px 14px",
                background:
                  "color-mix(in srgb, var(--dashboard-panel) 95%, transparent)",
              }}
            >
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                }}
              >
                Next destination
              </span>
              <div
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                  marginTop: 6,
                  wordBreak: "break-word",
                }}
              >
                {resolvedProjectId
                  ? `/project/${resolvedProjectId}`
                  : "/dashboard"}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 flex-wrap">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 no-underline"
            style={{
              height: 46,
              minWidth: 180,
              padding: "0 18px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              ...typography.bodyStrong,
            }}
          >
            <LayoutDashboard size={16} />
            Back to dashboard
          </Link>
          <Link
            href={resolvedProjectId ? `/project/${resolvedProjectId}` : "/dashboard"}
            className="inline-flex items-center justify-center gap-2 no-underline"
            style={{
              height: 46,
              minWidth: 180,
              padding: "0 18px",
              borderRadius: borderRadius.lg,
              border: "none",
              color: "#fff7ed",
              backgroundImage:
                "linear-gradient(135deg, var(--primary), var(--secondary))",
              boxShadow: "0 10px 22px rgb(255 106 24 / 0.18)",
              ...typography.bodyStrong,
            }}
          >
            Open project
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </article>
    </section>
  );
}
