import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const MicroserviceRepositoryImportPageContent = dynamic(
  () =>
    import("@/components/projects/MicroserviceRepositoryImportPageContent").then(
      (mod) => mod.MicroserviceRepositoryImportPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="repository import"
        description="Preparing the repository import workspace."
      />
    ),
  },
);

const MonolithRepositoryImportPageContent = dynamic(
  () =>
    import("@/components/projects/MonolithRepositoryImportPageContent").then(
      (mod) => mod.MonolithRepositoryImportPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="repository import"
        description="Preparing the repository import workspace."
      />
    ),
  },
);

export default async function ProjectRepositoryImportPage({
  searchParams,
}: {
  searchParams: Promise<{ architecture?: string }>;
}) {
  const { architecture } = await searchParams;

  if (architecture === "monolith") {
    return <MonolithRepositoryImportPageContent />;
  }

  return <MicroserviceRepositoryImportPageContent />;
}
