"use client";

import { useEffect, useState } from "react";
import { RouteLoader } from "@/components/loading/RouteLoader";
import { ProjectAnalyticsSection } from "@/components/projects/workspace/ProjectAnalyticsSection";
import { ProjectCodeQualitySection } from "@/components/projects/workspace/ProjectCodeQualitySection";
import { ProjectSecurityReportSection } from "@/components/projects/workspace/ProjectSecurityReportSection";
import { ProjectDeploymentsSection } from "@/components/projects/workspace/ProjectDeploymentsSection";
import { ProjectDomainsSection } from "@/components/projects/workspace/ProjectDomainsSection";
import { ProjectEnvironmentVariablesSection } from "@/components/projects/workspace/ProjectEnvironmentVariablesSection";
import { MicroserviceProjectLogsSection } from "@/components/projects/workspace/MicroserviceProjectLogsSection";
import { ProjectLogsSection } from "@/components/projects/workspace/ProjectLogsSection";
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
  const [mounted, setMounted] = useState(false);
  const {
    projectName,
    loading,
    error,
    notFound,
    databaseDeployments,
    clusterProject,
    monolithDetail,
    microserviceProject,
  } = useProjectWorkspaceData(projectId);

  const sectionLabel = sectionLabels[section];

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setMounted(true);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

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
    !mounted ||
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
      sectionContent = microserviceProject ? (
        <MicroserviceProjectLogsSection
          microserviceProject={microserviceProject}
        />
      ) : (
        <ProjectLogsSection
          databaseDeployments={databaseDeployments}
          clusterProject={clusterProject}
          monolithDetail={monolithDetail}
          microserviceProject={microserviceProject}
        />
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
          clusterProject={clusterProject}
        />
      );
      break;
    case "codeQuality":
      sectionContent = (
        <ProjectCodeQualitySection
          projectId={projectId}
          projectName={projectName}
          workspaceNamespace={microserviceProject?.workspaceNamespace || null}
        />
      );
      break;
    case "securityReport":
      sectionContent = (
        <ProjectSecurityReportSection
          projectId={projectId}
          projectName={projectName}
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
          clusterProject={clusterProject}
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

      {!error && !notFound ? <>{sectionContent}</> : null}
    </div>
  );
}
