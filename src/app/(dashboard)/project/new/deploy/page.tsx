import { MonolithDeploymentLoadingPageContent } from "@/components/projects/MonolithDeploymentLoadingPageContent";
import { MicroserviceDeploymentLoadingPageContent } from "@/components/projects/microservice-deployment";
import { parsePositiveInteger } from "@/lib/monolith-deployment";

export default async function ProjectDeployPage({
  searchParams,
}: {
  searchParams: Promise<{
    architecture?: string;
    jenkinsJobName?: string;
    projectId?: string;
    projectName?: string;
    queueItemId?: string;
    repository?: string;
  }>;
}) {
  const {
    architecture,
    jenkinsJobName,
    projectId,
    projectName,
    queueItemId,
    repository,
  } = await searchParams;

  if (architecture === "monolith") {
    return <MonolithDeploymentLoadingPageContent />;
  }

  if (architecture === "microservices") {
    return (
      <MicroserviceDeploymentLoadingPageContent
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

  return null;
}
