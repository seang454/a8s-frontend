import dynamic from "next/dynamic";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";

const NewProjectPageContent = dynamic(
  () =>
    import("@/components/projects/NewProjectPageContent").then(
      (mod) => mod.NewProjectPageContent,
    ),
  {
    loading: () => (
      <DashboardMascotLoadingScreen
        title="new project"
        description="Preparing your project setup workspace."
      />
    ),
  },
);

export default function NewProjectPage() {
  return <NewProjectPageContent />;
}
