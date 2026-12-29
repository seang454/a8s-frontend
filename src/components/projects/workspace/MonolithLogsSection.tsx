"use client";

import { useState, type ComponentProps } from "react";
import { useSearchParams } from "next/navigation";
import { AppLogSection } from "@/components/projects/workspace/AppLogSection";
import { ProjectLogsSection } from "@/components/projects/workspace/ProjectLogsSection";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

/** How the app was built, and what it writes since then. */
export function MonolithLogsSection({
  projectId,
  ...build
}: { projectId: string } & ComponentProps<typeof ProjectLogsSection>) {
  const { t } = useDashboardI18n();
  const parameters = useSearchParams();
  const [view, setView] = useState<"build" | "app">(parameters.get("view") === "app" ? "app" : "build");

  return (
    <div className="grid grid-cols-1 gap-4">
      <SegmentedControl
        label={t("Which log")}
        value={view}
        options={[
          { value: "build", label: t("Build log") },
          { value: "app", label: t("App log") },
        ]}
        onChange={setView}
        className="justify-self-start"
      />
      {view === "app" ? <AppLogSection projectId={projectId} /> : <ProjectLogsSection {...build} releaseId={parameters.get("build")} />}
    </div>
  );
}
