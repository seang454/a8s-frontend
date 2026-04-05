import { NewProjectSetupPageContent } from "@/components/projects/NewProjectSetupPageContent";
import type { ArchitectureId } from "@/data/projects/project-architecture";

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
