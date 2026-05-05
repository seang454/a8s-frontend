import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const MicroserviceRepositoryImportPageContent = dynamic(
  () =>
    import("@/components/projects/MicroserviceRepositoryImportPageContent").then(
      (mod) => mod.MicroserviceRepositoryImportPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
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
      <RouteLoader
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
