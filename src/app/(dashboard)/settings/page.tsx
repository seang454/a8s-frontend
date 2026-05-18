import dynamic from "next/dynamic";
import { RouteLoader } from "@/components/loading/RouteLoader";
import { requireSession } from "@/lib/auth-session";

import { headers } from "next/headers";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { resolveBackendUserSession } from "@/lib/live-project-route";

const SettingsPageContent = dynamic(
  () =>
    import("@/components/settings/SettingsPageContent").then(
      (mod) => mod.SettingsPageContent,
    ),
  {
    loading: () => (
      <RouteLoader
        title="settings"
        description="Preparing your settings workspace."
      />
    ),
  },
);

export default async function SettingsPage() {
  const session = await requireSession("/settings");
  const requestHeaders = await headers();
  const backendUserSession = await resolveBackendUserSession(requestHeaders);

  let projectOptions: string[] = [];

  if (backendUserSession.ok) {
    const { keycloakAccessToken, backendUserId } = backendUserSession.data;
    try {
      const response = await fetch(
        `${getBackendApiBaseUrl()}/api/v1/projects/live?userId=${encodeURIComponent(backendUserId)}`,
        {
          headers: {
            Authorization: `Bearer ${keycloakAccessToken}`,
          },
          next: { revalidate: 0 },
        },
      );
      if (response.ok) {
        const projects = await response.json();
        if (Array.isArray(projects)) {
          projectOptions = projects
            .map((p: { projectName?: string; name?: string }) => p.projectName || p.name)
            .filter((val): val is string => Boolean(val));
        }
      }
    } catch (error) {
      console.error("Failed to fetch project options for settings", error);
    }
  }

  return (
    <SettingsPageContent
      initialAlertConfig={{
        userId: session.user.id || "current-user",
        emailAddress: session.user.email || "",
        telegramChatId: "",
        emailEnabled: Boolean(session.user.email),
        telegramEnabled: false,
      }}
      projectOptions={projectOptions}
    />
  );
}
