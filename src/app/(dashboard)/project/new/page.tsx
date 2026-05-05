import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";

const NewProjectPageContent = dynamic(
  () =>
    import("@/components/projects/NewProjectPageContent").then(
      (mod) => mod.NewProjectPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="new project"
        description="Preparing your project setup workspace."
      />
    ),
  },
);

export default function NewProjectPage() {
  return <NewProjectPageContent />;
}
