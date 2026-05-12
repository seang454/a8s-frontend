"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { authClient } from "@/lib/auth-client";
import { callBackendSessionOnboarding } from "@/lib/keycloak-onboarding-sync";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { setWorkspaceState, type ProvisioningStatus } from "@/store/slices/workspace-slice";

const disabledBootstrapPaths = new Set([
  "/sign-in",
  "/sign-out",
  "/account-recovery",
]);

const maxAttempts = 4;
const retryDelayMs = 2500;

function isTransientWorkspaceBootstrapIssue(message: string, status?: number) {
  if (status && [502, 503, 504].includes(status)) {
    return true;
  }

  return /failed to ensure kubernetes workspace infrastructure|failed to connect to the kubernetes api server|failed to fetch|failed to load backend onboarding status|failed to load backend workspace bootstrap status|could not reach the backend onboarding endpoint|could not reach the backend workspace bootstrap endpoint|a keycloak access token is required before workspace bootstrap|load failed|networkerror/i.test(
    message,
  );
}

export function SessionWorkspaceBootstrap() {
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();
  const dispatch = useAppDispatch();
  const completedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const userId = session?.user?.id ?? null;
    if (
      isPending
      || !userId
      || disabledBootstrapPaths.has(pathname)
      || completedUserIdRef.current === userId
    ) {
      return undefined;
    }

    let cancelled = false;
    let attempt = 0;
    let retryTimer: number | null = null;

    const readString = (payload: unknown, key: string) =>
      payload
      && typeof payload === "object"
      && key in payload
      && typeof payload[key as keyof typeof payload] === "string"
        ? String(payload[key as keyof typeof payload]).trim()
        : null;

    const scheduleRetry = () => {
      if (cancelled || attempt >= maxAttempts) {
        return;
      }

      retryTimer = window.setTimeout(() => {
        retryTimer = null;
        void runBootstrap();
      }, retryDelayMs);
    };

    const runBootstrap = async () => {
      attempt += 1;

      try {
        const result = await callBackendSessionOnboarding("POST");
        if (cancelled) {
          return;
        }

        const payload = result.payload;
        const onboarded =
          payload
          && typeof payload === "object"
          && "onboarded" in payload
          && typeof payload.onboarded === "boolean"
            ? payload.onboarded
            : null;
        const provisioningStatus = readString(payload, "provisioningStatus") as ProvisioningStatus | null;
        const workspaceId = readString(payload, "workspaceId");
        const namespace = readString(payload, "namespace") ?? "";

        if (provisioningStatus || workspaceId) {
          dispatch(setWorkspaceState({
            workspaceId,
            provisioningStatus,
            namespace,
          }));
        }

        if (result.response.ok && onboarded === true) {
          completedUserIdRef.current = userId;
          return;
        }

        if (result.response.ok) {
          scheduleRetry();
          return;
        }

        if (isTransientWorkspaceBootstrapIssue(result.message, result.response.status)) {
          scheduleRetry();
          return;
        }

        console.warn(`[A8S onboarding] ${result.message}`);
      } catch (error) {
        if (cancelled) {
          return;
        }

        const message =
          error instanceof Error && error.message.trim().length > 0
            ? error.message
            : "Failed to refresh backend workspace bootstrap status.";

        if (isTransientWorkspaceBootstrapIssue(message)) {
          scheduleRetry();
          return;
        }

        console.warn(`[A8S onboarding] ${message}`);
      }
    };

    retryTimer = window.setTimeout(() => {
      retryTimer = null;
      void runBootstrap();
    }, 500);

    return () => {
      cancelled = true;
      if (retryTimer) {
        window.clearTimeout(retryTimer);
      }
    };
  }, [dispatch, isPending, pathname, session?.user?.id]);

  return null;
}
