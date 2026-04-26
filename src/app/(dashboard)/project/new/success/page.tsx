import { DatabaseDeploymentSuccessPageContent } from "@/components/projects/DatabaseDeploymentSuccessPageContent";
import { MicroserviceDeploymentSuccessPageContent } from "@/components/projects/microservice-deployment";
import { MonolithDeploymentSuccessPageContent } from "@/components/projects/MonolithDeploymentSuccessPageContent";

export default async function DatabaseDeploymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    architecture?: string;
    deploymentId?: string;
    projectId?: string;
    projectName?: string;
    repository?: string;
  }>;
}) {
  const { architecture, deploymentId, projectId, projectName, repository } =
    await searchParams;

  if (architecture === "monolith") {
    return (
      <MonolithDeploymentSuccessPageContent
        projectId={typeof projectId === "string" ? projectId : null}
        projectName={typeof projectName === "string" ? projectName : null}
        repositoryName={typeof repository === "string" ? repository : null}
      />
    );
  }

  if (architecture === "microservices") {
    return (
      <MicroserviceDeploymentSuccessPageContent
        projectId={typeof projectId === "string" ? projectId : null}
        projectName={typeof projectName === "string" ? projectName : null}
        repositoryName={typeof repository === "string" ? repository : null}
      />
    );
  }

  return (
    <DatabaseDeploymentSuccessPageContent
      deploymentId={typeof deploymentId === "string" ? deploymentId : null}
    />
  );
}
