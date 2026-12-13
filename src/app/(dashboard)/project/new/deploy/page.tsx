function parsePositiveInteger(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export default async function ProjectDeployPage({
  searchParams,
}: {
  searchParams: Promise<{
    architecture?: string;
    buildNumber?: string;
    deploymentId?: string;
    clusterId?: string;
    jenkinsJobName?: string;
    mode?: string;
    pipelineId?: string;
    projectId?: string;
    projectName?: string;
    queueItemId?: string;
    repository?: string;
    action?: string;
  }>;
}) {
  const searchParamsObj = await searchParams;
  const {
    architecture,
    buildNumber,
    deploymentId,
    clusterId,
    jenkinsJobName,
    mode,
    pipelineId,
    projectId,
    projectName,
    queueItemId,
    repository,
    action,
  } = searchParamsObj;

  if (architecture === "monolith") {
    const { MonolithDeploymentLoadingPageContent } = await import(
      "@/components/projects/MonolithDeploymentLoadingPageContent"
    );

    return (
      <MonolithDeploymentLoadingPageContent
        jenkinsJobName={typeof jenkinsJobName === "string" ? jenkinsJobName : null}
        projectId={typeof projectId === "string" ? projectId : null}
        projectName={typeof projectName === "string" ? projectName : null}
        queueItemId={
          typeof queueItemId === "string"
            ? parsePositiveInteger(queueItemId)
            : null
        }
        repositoryLabel={typeof repository === "string" ? repository : null}
      />
    );
  }

  if (architecture === "microservices") {
    const { MicroserviceDeploymentLoadingPageContent } = await import(
      "@/components/projects/microservice-deployment"
    );

    return (
      <MicroserviceDeploymentLoadingPageContent
        key={`microservices:${typeof projectId === "string" ? projectId : "unknown"}:${typeof buildNumber === "string" ? buildNumber : "no-build"}:${typeof queueItemId === "string" ? queueItemId : "no-queue"}:${typeof jenkinsJobName === "string" ? jenkinsJobName : "deploy-microservices"}`}
        buildNumber={
          typeof buildNumber === "string"
            ? parsePositiveInteger(buildNumber)
            : null
        }
        historyMode={mode === "history"}
        jenkinsJobName={typeof jenkinsJobName === "string" ? jenkinsJobName : null}
        pipelineId={typeof pipelineId === "string" ? pipelineId : null}
        projectId={typeof projectId === "string" ? projectId : null}
        projectName={typeof projectName === "string" ? projectName : null}
        queueItemId={
          typeof queueItemId === "string"
            ? parsePositiveInteger(queueItemId)
            : null
        }
        repositoryLabel={typeof repository === "string" ? repository : null}
      />
    );
  }

  if (architecture === "dbcluster") {
    const { ClusterDeploymentSuccessPageContent } = await import(
      "@/components/projects/ClusterDeploymentSuccessPageContent"
    );

    return (
      <ClusterDeploymentSuccessPageContent
        clusterId={
          typeof clusterId === "string"
            ? clusterId
            : typeof deploymentId === "string"
              ? deploymentId
              : null
        }
      />
    );
  }

  const { DatabaseDeploymentLoadingPageContent } = await import(
    "@/components/projects/DatabaseDeploymentLoadingPageContent"
  );

  return (
    <DatabaseDeploymentLoadingPageContent
      deploymentId={typeof deploymentId === "string" ? deploymentId : null}
      action={typeof action === "string" ? action : null}
    />
  );
}
