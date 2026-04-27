"use client";

import { useMemo, useState } from "react";
import { deploymentRows } from "@/data/deployments/deployment-data";
import {
  LogsDetail,
  LogsOverviewCards,
  LogsSidebar,
} from "@/components/dashboard/workspace-pages/LogsSections";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

export function LogsPageContent() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(deploymentRows[0]?.id ?? "");

  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return deploymentRows;
    }

    return deploymentRows.filter((row) =>
      [
        row.projectName,
        row.repo,
        row.branch,
        row.environment,
        row.commit,
        row.message,
      ].some((value) => value.toLowerCase().includes(normalizedQuery)),
    );
  }, [query]);

  const selectedDeployment =
    filteredRows.find((row) => row.id === selectedId) ?? filteredRows[0] ?? null;

  return (
    <section className="grid gap-6 w-full">
      <WorkspacePageHeader
        title="Workspace Logs"
        description="Review recent deployment output, inspect branch activity, and jump to the linked deployment when you need deeper build context."
      />

      <LogsOverviewCards />

      <div
        className="grid gap-5 min-w-0"
        style={{
          gridTemplateColumns: "minmax(280px, 360px) minmax(0, 1fr)",
        }}
      >
        <LogsSidebar
          query={query}
          onQueryChange={setQuery}
          rows={filteredRows}
          selectedDeploymentId={selectedDeployment?.id ?? null}
          onSelect={setSelectedId}
        />
        <LogsDetail deployment={selectedDeployment} />
      </div>
    </section>
  );
}
