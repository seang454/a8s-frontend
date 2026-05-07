"use client";

import { MonolithProjectDetailView } from "@/components/projects/LiveProjectDetail/MonolithProjectDetailView";
import { MicroserviceProjectDetailView } from "@/components/projects/LiveProjectDetail/MicroserviceProjectDetailView";

import type {
  LiveMonolithProjectRecord,
  LiveMicroserviceProjectRecord,
  LiveMonolithProjectReleaseRecord,
  LiveMicroserviceProjectServiceRecord,
} from "@/types/live-project";

type ApplicationProjectDetailViewProps = {
  project: LiveMonolithProjectRecord | LiveMicroserviceProjectRecord;
  releases: (
    | LiveMonolithProjectReleaseRecord
    | LiveMicroserviceProjectServiceRecord
  )[];
  kind: "monolith" | "microservices";
  projectId: string;
};

export function ApplicationProjectDetailView({
  project,
  releases,
  kind,
  projectId,
}: ApplicationProjectDetailViewProps) {
  if (kind === "monolith") {
    return (
      <MonolithProjectDetailView
        project={project as LiveMonolithProjectRecord}
        releases={releases as LiveMonolithProjectReleaseRecord[]}
        projectId={projectId}
      />
    );
  }

  if (kind === "microservices") {
    return (
      <MicroserviceProjectDetailView
        project={project as LiveMicroserviceProjectRecord}
        releases={releases as LiveMicroserviceProjectServiceRecord[]}
        projectId={projectId}
      />
    );
  }

  return null;
}
