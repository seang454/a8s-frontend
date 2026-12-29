"use client";

import { useEffect, useState } from "react";
import { Globe2 } from "lucide-react";
import { RouteLoader } from "@/components/loading/RouteLoader";
import { ProjectAnalyticsSection } from "@/components/projects/workspace/ProjectAnalyticsSection";
import { ProjectCodeQualitySection } from "@/components/projects/workspace/ProjectCodeQualitySection";
import { ProjectSecurityReportSection } from "@/components/projects/workspace/ProjectSecurityReportSection";
import { ProjectDeploymentsSection } from "@/components/projects/workspace/ProjectDeploymentsSection";
import { ProjectDomainsSection } from "@/components/projects/workspace/ProjectDomainsSection";
import { ProjectEnvironmentVariablesSection } from "@/components/projects/workspace/ProjectEnvironmentVariablesSection";
import { MicroserviceProjectLogsSection } from "@/components/projects/workspace/MicroserviceProjectLogsSection";
import { MonolithLogsSection } from "@/components/projects/workspace/MonolithLogsSection";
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
import { EmptyState } from "@/components/ui/empty-state";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type ProjectWorkspaceSectionPageContentProps = {
  projectId: string;
  section: ProjectWorkspaceSectionId;
};

export function ProjectWorkspaceSectionPageContent({
  projectId,
  section,
}: ProjectWorkspaceSectionPageContentProps) {
  const { t } = useDashboardI18n();
  const [mounted, setMounted] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const {
    projectName,
    loading,
    error,
    notFound,
    databaseDeployments,
    clusterProject,
    monolithDetail,
    microserviceProject,
    mutate,
  } = useProjectWorkspaceData(projectId);

  const isTransientServiceError = Boolean(
    error &&
      /service unavailable|bad gateway|gateway timeout|503|502|504|failed to fetch|network|econnrefused/i.test(
        error,
      ),
  );
  const isAutoReconnecting = isTransientServiceError && retryCount < 5;

  useEffect(() => {
    if (!error) {
      setRetryCount(0);
      return;
    }
    if (!isTransientServiceError || retryCount >= 5) return;
    const timer = window.setTimeout(() => {
      setRetryCount((prev) => prev + 1);
      mutate?.();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [error, isTransientServiceError, retryCount, mutate]);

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
        description={t("Preparing the {0} workspace.", [sectionLabel.toLowerCase()])}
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
      ) : monolithDetail ? (
        <MonolithLogsSection
          projectId={projectId}
          databaseDeployments={databaseDeployments}
          clusterProject={clusterProject}
          monolithDetail={monolithDetail}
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
      sectionContent = monolithDetail ? (
        <EmptyState
          framed
          icon={Globe2}
          title={t("Own domains are not available for this project yet")}
          description={t("Your app stays online at the address that A8S gave it.")}
        />
      ) : (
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
    <div className="grid grid-cols-1 gap-5">
      <WorkspacePageHeader
        projectId={projectId}
        projectName={projectName}
        sectionLabel={sectionLabel}
      />

      {error ? (
        <WorkspaceErrorState
          message={error}
          reconnecting={isAutoReconnecting}
          onRetry={() => {
            setRetryCount(0);
            mutate?.();
          }}
        />
      ) : null}

      {!error && notFound ? <WorkspaceNotFoundState /> : null}

      {!error && !notFound ? <>{sectionContent}</> : null}
    </div>
  );
}
