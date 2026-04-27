"use client";

import {
  GuideQuickLinksGrid,
  GuideSuggestedFlowCard,
} from "@/components/dashboard/workspace-pages/GuideSections";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

export function GuidePageContent() {
  return (
    <section className="grid gap-6 w-full">
      <WorkspacePageHeader
        title="Workspace Guide"
        description="A short map for moving around A8S: where to create, deploy, scan, monitor, and connect to the parts you use every day."
      />

      <GuideQuickLinksGrid />
      <GuideSuggestedFlowCard />
    </section>
  );
}
