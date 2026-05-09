"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { callBackendWorkspaceBootstrap } from "@/lib/keycloak-onboarding-sync";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { setWorkspaceState, ProvisioningStatus } from "@/store/slices/workspace-slice";

type DashboardOnboardingConsoleLoggerProps = {
  keycloakUserId: string | null;
};

export function DashboardOnboardingConsoleLogger({
  keycloakUserId,
}: DashboardOnboardingConsoleLoggerProps) {
  const pathname = usePathname();
  const dispatch = useAppDispatch();

  useEffect(() => {
    const prefix = "[A8S onboarding]";
    const resolvedKeycloakUserId = keycloakUserId ?? "";
    const shouldRunOnboardingProbe = pathname === "/dashboard";
    const maxAttempts = 6;
    const retryDelayMs = 2500;

    if (!shouldRunOnboardingProbe) {
      return;
    }

    if (!resolvedKeycloakUserId) {
      console.warn(`${prefix} skipped: No linked Keycloak account was found for this session.`);
      return;
    }

    let cancelled = false;
    let attempt = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    function isTransientOnboardingIssue(message: string, status?: number) {
      if (status && [502, 503, 504].includes(status)) {
        return true;
      }

      return /failed to ensure kubernetes workspace infrastructure|failed to connect to the kubernetes api server|failed to fetch|failed to load backend onboarding status|failed to load backend workspace bootstrap status|could not reach the backend onboarding endpoint|could not reach the backend workspace bootstrap endpoint|a keycloak access token is required before workspace bootstrap|load failed|networkerror/i.test(message);
    }

    function scheduleRetry() {
      if (cancelled || attempt >= maxAttempts) {
        return;
      }

      retryTimer = setTimeout(() => {
        retryTimer = null;
        void refreshOnboarding();
      }, retryDelayMs);
    }

    async function refreshOnboarding() {
      attempt += 1;

      try {
        const onboardingResult = await callBackendWorkspaceBootstrap("POST");
        const payload = onboardingResult.payload;
        const onboarded =
          payload
          && typeof payload === "object"
          && "onboarded" in payload
          && typeof payload.onboarded === "boolean"
            ? payload.onboarded
            : null;
        
        const provisioningStatus = 
          payload
          && typeof payload === "object"
          && "provisioningStatus" in payload
          && typeof payload.provisioningStatus === "string"
            ? payload.provisioningStatus as ProvisioningStatus
            : null;

        const workspaceId = 
          payload
          && typeof payload === "object"
          && "workspaceId" in payload
          && typeof payload.workspaceId === "string"
            ? payload.workspaceId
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
        
        // Update Redux state
        if (provisioningStatus || workspaceId) {
          dispatch(setWorkspaceState({
            workspaceId,
            provisioningStatus,
            namespace
          }));
        }

        if (cancelled) {
          return;
        }

        if (onboardingResult.response.ok && onboarded === true) {
          console.info(
            `${prefix} success: Keycloak user ${resolvedKeycloakUserId} checked successfully. onboarded=${String(onboarded)} emailVerified=${String(emailVerified)}${namespace ? ` namespace=${namespace}` : ""}`,
          );
          return;
        }

        if (onboardingResult.response.ok) {
          console.warn(
            `${prefix} waiting: onboarded=${String(onboarded)} emailVerified=${String(emailVerified)}${namespace ? ` namespace=${namespace}` : ""}`,
          );
          scheduleRetry();
          return;
        }

        if (isTransientOnboardingIssue(onboardingResult.message, onboardingResult.response.status)) {
          console.warn(`${prefix} waiting: ${onboardingResult.message}`);
          scheduleRetry();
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
          scheduleRetry();
          return;
        }

        console.error(`${prefix} error: ${errorMessage}`);
      }
    }

    void refreshOnboarding();

    return () => {
      cancelled = true;
      if (retryTimer) {
        clearTimeout(retryTimer);
      }
    };
  }, [keycloakUserId, pathname, dispatch]);

  return null;
}
