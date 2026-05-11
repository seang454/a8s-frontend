"use client";

import { useEffect, useState } from "react";
import { NamespaceLogsWorkspace } from "@/components/dashboard/workspace-pages/LogsSections";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  readCachedWorkspaceNamespace,
  resolveWorkspaceNamespace,
} from "@/lib/workspace-namespace-client";

export function LogsPageContent() {
  const workspaceNamespace = useAppSelector((state) => state.workspace.namespace);
  const [fetchedNamespace, setFetchedNamespace] = useState<string | null>(() =>
    readCachedWorkspaceNamespace(),
  );
  const resolvedNamespace = workspaceNamespace || fetchedNamespace;

  useEffect(() => {
    if (workspaceNamespace) {
      return;
    }

    let cancelled = false;

    void resolveWorkspaceNamespace("")
      .then((namespace) => {
        if (!cancelled) {
          setFetchedNamespace(namespace || null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedNamespace(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [workspaceNamespace]);

  return (
    <section className="grid gap-6 w-full">
      <WorkspacePageHeader
        title="Workspace Logs"
        description="Live Kubernetes logs from every pod in your workspace namespace."
      />

      <NamespaceLogsWorkspace namespace={resolvedNamespace} />
    </section>
  );
}
