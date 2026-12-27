"use client";

import { useEffect, useState } from "react";
import { NamespaceLogsWorkspace } from "@/components/dashboard/workspace-pages/LogsSections";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { useAppSelector } from "@/hooks/useAppSelector";
import { resolveExistingWorkspaceNamespace } from "@/lib/workspace-namespace-client";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function LogsPageContent() {
  const { t } = useDashboardI18n();
  const workspaceNamespace = useAppSelector((state) => state.workspace.namespace);
  const [fetchedNamespace, setFetchedNamespace] = useState<string | null>(null);
  const resolvedNamespace = workspaceNamespace || fetchedNamespace;

  useEffect(() => {
    if (workspaceNamespace) {
      return;
    }

    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    async function tryResolveNamespace() {
      try {
        const namespace = await resolveExistingWorkspaceNamespace(null, {
          useCache: false,
        });
        if (cancelled) return;
        if (namespace) {
          setFetchedNamespace(namespace);
        } else {
          // Namespace not available yet — backend may be restarting, retry in 10s
          retryTimer = setTimeout(tryResolveNamespace, 10_000);
        }
      } catch {
        if (!cancelled) {
          // Network error or 503 — retry in 10s
          retryTimer = setTimeout(tryResolveNamespace, 10_000);
        }
      }
    }

    void tryResolveNamespace();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [workspaceNamespace]);

  return (
    <section className="grid gap-5 w-full">
      <WorkspacePageHeader
        title={t("Logs explorer")}
        description={t("Stream live logs from running project pods and containers.")}
      />

      <NamespaceLogsWorkspace namespace={resolvedNamespace} />
    </section>
  );
}
