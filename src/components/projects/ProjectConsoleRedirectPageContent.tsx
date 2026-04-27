"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderKanban, LoaderCircle, Server } from "lucide-react";
import { fetchDatabaseDeployments } from "@/lib/database-deployment-client";
import { toProjectSlug } from "@/lib/database-deployment-ui";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

export function ProjectConsoleRedirectPageContent({
  projectId,
}: {
  projectId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function resolveConsoleRoute() {
      const result = await fetchDatabaseDeployments();

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setError(result.message || "Could not load database deployments.");
        return;
      }

      const projectDeployments = result.data.filter(
        (deployment) => toProjectSlug(deployment.projectName) === projectId,
      );

      const preferredDeployment =
        projectDeployments.find(
          (deployment) => deployment.serviceHost && deployment.servicePort,
        ) || projectDeployments[0];

      if (!preferredDeployment) {
        setError("No database deployment was found for this project yet.");
        return;
      }

      router.replace(`/database-deployments/${preferredDeployment.id}/console`);
    }

    void resolveConsoleRoute();

    return () => {
      cancelled = true;
    };
  }, [projectId, router]);

  if (error) {
    return (
      <section
        className="grid place-items-center"
        style={{
          minHeight: "calc(100vh - 180px)",
        }}
      >
        <div
          className="grid gap-4"
          style={{
            width: "min(100%, 520px)",
            padding: "24px",
            borderRadius: borderRadius.xl,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
            textAlign: "center",
          }}
        >
          <div
            className="inline-flex items-center justify-center"
            style={{
              width: 52,
              height: 52,
              margin: "0 auto",
              borderRadius: borderRadius.circle,
              background: "var(--dashboard-accent-soft)",
              color: "var(--dashboard-accent)",
            }}
          >
            <Server size={20} />
          </div>
          <div className="grid gap-1.5">
            <h1
              style={{
                ...typography.subtitle,
                margin: 0,
                color: "var(--dashboard-text)",
              }}
            >
              Could not open project console
            </h1>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {error}
            </p>
          </div>
          <div className="flex justify-center">
            <Link
              href={`/project/${projectId}`}
              className="inline-flex min-h-11 items-center justify-center gap-2 no-underline"
              style={{
                padding: "0 16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                color: "var(--dashboard-text)",
                ...typography.button,
              }}
            >
              <FolderKanban size={16} />
              Back to Project
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="grid place-items-center"
      style={{
        minHeight: "calc(100vh - 180px)",
      }}
    >
      <div
        className="grid gap-3 justify-items-center"
        style={{
          color: "var(--dashboard-muted)",
          textAlign: "center",
        }}
      >
        <LoaderCircle size={24} className="animate-spin" />
        <span style={typography.body}>Opening database console…</span>
      </div>
    </section>
  );
}
