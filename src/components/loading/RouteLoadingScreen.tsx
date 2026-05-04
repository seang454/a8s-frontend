import { MascotLoadingScene } from "@/components/loading/MascotLoadingScene";
import { withBrandOpacity, withThemeOpacity } from "@/styles/colors";

type RouteLoadingScreenProps = {
  description?: string;
  status?: string;
  title?: string;
  tone?: "default" | "dashboard" | "sign-out";
};

export function RouteLoadingScreen({
  description,
  status,
  title = "Loading...",
  tone = "default",
}: RouteLoadingScreenProps) {
  return (
    <main
      className="min-h-screen grid overflow-hidden"
      style={{
        placeItems: "center",
        padding: "32px 20px",
        background: "var(--app-background)",
      }}
    >
      <MascotLoadingScene
        description={description}
        status={status}
        title={title}
        tone={tone}
      />
    </main>
  );
}
