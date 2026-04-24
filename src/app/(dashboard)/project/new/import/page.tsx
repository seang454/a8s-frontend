import { MicroserviceRepositoryImportPageContent } from "@/components/projects/MicroserviceRepositoryImportPageContent";
import { MonolithRepositoryImportPageContent } from "@/components/projects/MonolithRepositoryImportPageContent";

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
