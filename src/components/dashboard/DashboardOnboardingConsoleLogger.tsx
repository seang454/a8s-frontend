"use client";

import { useEffect } from "react";
import { callBackendKeycloakOnboarding } from "@/lib/keycloak-onboarding-sync";

type DashboardOnboardingConsoleLoggerProps = {
  keycloakUserId: string | null;
};

export function DashboardOnboardingConsoleLogger({
  keycloakUserId,
}: DashboardOnboardingConsoleLoggerProps) {
  useEffect(() => {
    const prefix = "[A8S onboarding]";
    const resolvedKeycloakUserId = keycloakUserId ?? "";

    if (!resolvedKeycloakUserId) {
      console.warn(`${prefix} skipped: No linked Keycloak account was found for this session.`);
      return;
    }

    let cancelled = false;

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

        console.error(`${prefix} error: ${onboardingResult.message}`);
      } catch (error) {
        if (cancelled) {
          return;
        }

        const errorMessage =
          error instanceof Error && error.message.trim().length > 0
            ? error.message
            : `Failed to refresh backend onboarding for Keycloak user '${resolvedKeycloakUserId}'.`;

        console.error(`${prefix} error: ${errorMessage}`);
      }
    }

    void refreshOnboarding();

    return () => {
      cancelled = true;
    };
  }, [keycloakUserId]);

  return null;
}
