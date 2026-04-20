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
        background:
          `radial-gradient(circle at 50% 34%, ${withBrandOpacity("primary", 0.14)} 0%, transparent 32%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.98)} 0%, ${withThemeOpacity("surfaceStrong", 0.94)} 100%)`,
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
