import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";
import type { ArchitectureId } from "@/data/projects/project-architecture";

const NewProjectSetupPageContent = dynamic(
  () =>
    import("@/components/projects/NewProjectSetupPageContent").then(
      (mod) => mod.NewProjectSetupPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="project setup"
        description="Preparing the project setup workspace."
      />
    ),
  },
);

const validArchitectures: ArchitectureId[] = ["monolith", "microservice", "database"];

export default async function NewProjectSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ architecture?: string }>;
}) {
  const { architecture } = await searchParams;
  const initialArchitecture = validArchitectures.includes(architecture as ArchitectureId)
    ? (architecture as ArchitectureId)
    : "microservice";

  return <NewProjectSetupPageContent initialArchitecture={initialArchitecture} />;
}
