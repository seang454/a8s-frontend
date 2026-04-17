"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { callBackendKeycloakOnboarding } from "@/lib/keycloak-onboarding-sync";

type DashboardOnboardingConsoleLoggerProps = {
  keycloakUserId: string | null;
};

export function DashboardOnboardingConsoleLogger({
  keycloakUserId,
}: DashboardOnboardingConsoleLoggerProps) {
  const pathname = usePathname();

  useEffect(() => {
    const prefix = "[A8S onboarding]";
    const resolvedKeycloakUserId = keycloakUserId ?? "";
    const shouldRunOnboardingProbe = pathname === "/dashboard";

    if (!shouldRunOnboardingProbe) {
      return;
    }

    if (!resolvedKeycloakUserId) {
      console.warn(`${prefix} skipped: No linked Keycloak account was found for this session.`);
      return;
    }

    let cancelled = false;

    function isTransientOnboardingIssue(message: string, status?: number) {
      if (status && [502, 503, 504].includes(status)) {
        return true;
      }

      return /failed to ensure kubernetes workspace infrastructure|failed to connect to the kubernetes api server|failed to fetch|failed to load backend onboarding status|could not reach the backend onboarding endpoint|load failed|networkerror/i.test(message);
    }

    async function refreshOnboarding() {
      try {
        const onboardingResult = await callBackendKeycloakOnboarding(
          resolvedKeycloakUserId,
          "GET",
        );
        const payload = onboardingResult.payload;
        const onboarded =
          payload
          && typeof payload === "object"
          && "onboarded" in payload
          && typeof payload.onboarded === "boolean"
            ? payload.onboarded
            : null;
        const emailVerified =
          payload
          && typeof payload === "object"
          && "emailVerified" in payload
          && typeof payload.emailVerified === "boolean"
            ? payload.emailVerified
            : null;
        const namespace =
          payload
          && typeof payload === "object"
          && "namespace" in payload
          && typeof payload.namespace === "string"
            ? payload.namespace.trim()
            : "";

        if (cancelled) {
          return;
        }

        if (onboardingResult.response.ok) {
          console.info(
            `${prefix} success: Keycloak user ${resolvedKeycloakUserId} checked successfully. onboarded=${String(onboarded)} emailVerified=${String(emailVerified)}${namespace ? ` namespace=${namespace}` : ""}`,
          );
          return;
        }

        if (isTransientOnboardingIssue(onboardingResult.message, onboardingResult.response.status)) {
          console.warn(`${prefix} waiting: ${onboardingResult.message}`);
          return;
        }

        console.error(`${prefix} error: ${onboardingResult.message}`);
      } catch (error) {
        if (cancelled) {
          return;
        }

        const errorMessage =
          error instanceof Error && error.message.trim().length > 0
            ? error.message
            : `Failed to refresh backend onboarding for Keycloak user '${resolvedKeycloakUserId}'.`;

        if (isTransientOnboardingIssue(errorMessage)) {
          console.warn(`${prefix} waiting: ${errorMessage}`);
          return;
        }

        console.error(`${prefix} error: ${errorMessage}`);
      }
    }

    void refreshOnboarding();

    return () => {
      cancelled = true;
    };
  }, [keycloakUserId, pathname]);

  return null;
}
