import { RouteLoadingScreen } from "@/components/loading/RouteLoadingScreen";

type DashboardMascotLoadingScreenProps = {
  description: string;
  title?: string;
  status?: string;
};

export function DashboardMascotLoadingScreen({
  description,
  title,
  status,
}: DashboardMascotLoadingScreenProps) {
  return (
    <RouteLoadingScreen
      description={description}
      status={status ?? (title ? `Opening ${title}` : "Opening workspace")}
      title={title}
      tone="dashboard"
    />
  );
}
