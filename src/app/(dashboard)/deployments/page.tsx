import { DeploymentsPageContent } from "@/components/deployments/DeploymentsPageContent";
import {
  deploymentProjects,
  deploymentRows,
} from "@/data/deployments/deployment-data";

export default function DeploymentsPage() {
  return (
    <DeploymentsPageContent
      rows={deploymentRows}
      projectCount={deploymentProjects.length}
    />
  );
}
