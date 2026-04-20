import { RouteLoadingScreen } from "@/components/loading/RouteLoadingScreen";

export default function SignOutLoading() {
  return (
    <RouteLoadingScreen
      description="Preparing the secure logout handoff."
      status="Starting sign out"
      tone="sign-out"
    />
  );
}
