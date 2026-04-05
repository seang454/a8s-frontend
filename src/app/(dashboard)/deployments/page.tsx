import { DeploymentsPageContent } from "@/components/deployments/DeploymentsPageContent";
import {
  deploymentProjects,
  deploymentRows,
} from "@/components/deployments/deployment-data";

export default function DeploymentsPage() {
  return (
    <DeploymentsPageContent
      rows={deploymentRows}
      projectCount={deploymentProjects.length}
    />
  );
}
