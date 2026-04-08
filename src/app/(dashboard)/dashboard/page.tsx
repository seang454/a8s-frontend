import { ProjectsDashboardContent } from "@/components/dashboard/ProjectsDashboardContent";
import { deploymentProjects } from "@/data/deployments/deployment-data";

export default function DashboardPage() {
  return <ProjectsDashboardContent projects={deploymentProjects} />;
}
