"use client";

import { MonolithProjectDetailView } from "@/components/projects/LiveProjectDetail/MonolithProjectDetailView";
import { MicroserviceProjectDetailView } from "@/components/projects/LiveProjectDetail/MicroserviceProjectDetailView";

import type {
  LiveMicroserviceProjectRecord,
  LiveMicroserviceProjectServiceRecord,
  LiveMonolithProjectRecord,
  LiveMonolithProjectReleaseRecord,
} from "@/types/live-project";

type ApplicationProjectDetailViewProps = {
  project: LiveMonolithProjectRecord | LiveMicroserviceProjectRecord;
  releases: (
    | LiveMonolithProjectReleaseRecord
    | LiveMicroserviceProjectServiceRecord
  )[];
  kind: "monolith" | "microservices";
  projectId: string;
  mutate?: () => void;
};

export function ApplicationProjectDetailView({
  project,
  releases,
  kind,
  projectId,
  mutate,
}: ApplicationProjectDetailViewProps) {
  if (kind === "monolith") {
    return (
      <MonolithProjectDetailView
        project={project as LiveMonolithProjectRecord}
        releases={releases as LiveMonolithProjectReleaseRecord[]}
        projectId={projectId}
        mutate={mutate}
      />
    );
  }

  if (kind === "microservices") {
    return (
      <MicroserviceProjectDetailView
        project={project as LiveMicroserviceProjectRecord}
        releases={releases as LiveMicroserviceProjectServiceRecord[]}
        projectId={projectId}
        mutate={mutate}
      />
    );
  }

  return null;
}