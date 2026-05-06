"use client";

import { RouteLoader } from "@/components/loading/RouteLoader";
import { ProjectAnalyticsSection } from "@/components/projects/workspace/ProjectAnalyticsSection";
import { ProjectDeploymentsSection } from "@/components/projects/workspace/ProjectDeploymentsSection";
import { ProjectDomainsSection } from "@/components/projects/workspace/ProjectDomainsSection";
import { ProjectEnvironmentVariablesSection } from "@/components/projects/workspace/ProjectEnvironmentVariablesSection";
import { ProjectLogsSection } from "@/components/projects/workspace/ProjectLogsSection";
import { MicroserviceProjectLogsSection } from "@/components/projects/workspace/MicroserviceProjectLogsSection";
import { ProjectSettingsSection } from "@/components/projects/workspace/ProjectSettingsSection";
import {
  WorkspaceErrorState,
  WorkspaceNotFoundState,
  WorkspacePageHeader,
  sectionLabels,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import {
  type ProjectWorkspaceSectionId,
  useProjectWorkspaceData,
} from "@/components/projects/workspace/useProjectWorkspaceData";

type ProjectWorkspaceSectionPageContentProps = {
  projectId: string;
  section: ProjectWorkspaceSectionId;
};

export function ProjectWorkspaceSectionPageContent({
  projectId,
  section,
}: ProjectWorkspaceSectionPageContentProps) {
  const {
    projectName,
    loading,
    error,
    notFound,
    databaseDeployments,
    monolithDetail,
    microserviceProject,
  } = useProjectWorkspaceData(projectId);

  const sectionLabel = sectionLabels[section];
  const waitingForEnvironmentProject =
    section === "environmentVariables" &&
    loading &&
    !error &&
    !notFound &&
    !monolithDetail &&
    !microserviceProject;
  const waitingForLogsProject =
    section === "logs" &&
    loading &&
    !error &&
    !notFound &&
    databaseDeployments.length === 0 &&
    !monolithDetail &&
    !microserviceProject;

  if (
    (loading && !projectName && !error)
    || waitingForEnvironmentProject
    || waitingForLogsProject
  ) {
    return (
      <RouteLoader
        title={sectionLabel}
        description={`Preparing the ${sectionLabel.toLowerCase()} workspace.`}
      />
    );
  }

  let sectionContent = null;
  switch (section) {
    case "deployments":
      sectionContent = (
        <ProjectDeploymentsSection
          databaseDeployments={databaseDeployments}
          monolithDetail={monolithDetail}
          microserviceProject={microserviceProject}
        />
      );
      break;
    case "logs":
      sectionContent = (
        microserviceProject ? (
          <MicroserviceProjectLogsSection
            microserviceProject={microserviceProject}
          />
        ) : (
          <ProjectLogsSection
            databaseDeployments={databaseDeployments}
            monolithDetail={monolithDetail}
            microserviceProject={microserviceProject}
          />
        )
      );
      break;
    case "analytics":
      sectionContent = (
        <ProjectAnalyticsSection
          projectId={projectId}
          projectName={projectName}
          databaseDeployments={databaseDeployments}
          monolithDetail={monolithDetail}
          microserviceProject={microserviceProject}
        />
      );
      break;
    case "environmentVariables":
      sectionContent = (
        <ProjectEnvironmentVariablesSection
          monolithDetail={monolithDetail}
          microserviceProject={microserviceProject}
        />
      );
      break;
    case "domains":
      sectionContent = (
        <ProjectDomainsSection
          projectId={projectId}
          databaseDeployments={databaseDeployments}
          monolithDetail={monolithDetail}
          microserviceProject={microserviceProject}
        />
      );
      break;
    case "settings":
      sectionContent = (
        <ProjectSettingsSection
          projectId={projectId}
          projectName={projectName}
          databaseDeployments={databaseDeployments}
          monolithDetail={monolithDetail}
          microserviceProject={microserviceProject}
        />
      );
      break;
    default:
      sectionContent = null;
  }

  return (
    <div className="grid gap-5" style={{ marginTop: 20 }}>
      <WorkspacePageHeader
        projectId={projectId}
        projectName={projectName}
        sectionLabel={sectionLabel}
      />

      {error ? <WorkspaceErrorState message={error} /> : null}

      {!error && notFound ? <WorkspaceNotFoundState /> : null}

      {!error && !notFound ? (
        <>
          {sectionContent}
        </>
      ) : null}
    </div>
  );
}
