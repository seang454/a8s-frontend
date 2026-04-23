import { MonolithDeploymentLoadingPageContent } from "@/components/projects/MonolithDeploymentLoadingPageContent";

export default async function ProjectDeployPage({
  searchParams,
}: {
  searchParams: Promise<{ architecture?: string }>;
}) {
  const { architecture } = await searchParams;

  if (architecture === "monolith") {
    return <MonolithDeploymentLoadingPageContent />;
  }

  return null;
}
