import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";
import type { ArchitectureId } from "@/data/projects/project-architecture";

const validArchitectures: ArchitectureId[] = ["monolith", "microservice", "database"];

const MonolithProjectConfigPageContent = dynamic(
  () =>
    import("@/components/projects/MonolithProjectConfigPageContent").then(
      (mod) => mod.MonolithProjectConfigPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="monolith setup"
        description="Preparing the monolith configuration workspace."
      />
    ),
  },
);

const MicroserviceRepositorySelectionPageContent = dynamic(
  () =>
    import("@/components/projects/MicroserviceRepositorySelectionPageContent").then(
      (mod) => mod.MicroserviceRepositorySelectionPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="microservice setup"
        description="Preparing the repository selection workspace."
      />
    ),
  },
);

const DatabaseProjectSetupContent = dynamic(
  () =>
    import("@/components/projects/DatabaseProjectSetupContent").then(
      (mod) => mod.DatabaseProjectSetupContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="database setup"
        description="Preparing the database setup workspace."
      />
    ),
  },
);

export default async function NewProjectSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ architecture?: string }>;
}) {
  const { architecture } = await searchParams;
  const initialArchitecture = validArchitectures.includes(architecture as ArchitectureId)
    ? (architecture as ArchitectureId)
    : "microservice";

  if (initialArchitecture === "monolith") {
    return <MonolithProjectConfigPageContent />;
  }

  if (initialArchitecture === "database") {
    return <DatabaseProjectSetupContent />;
  }

  return <MicroserviceRepositorySelectionPageContent />;
}
