"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MascotLoadingScene } from "@/components/loading/MascotLoadingScene";
import { authClient } from "@/lib/auth-client";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import {
  resetAuthUiState,
  setAuthUiFlowStatus,
  setAuthUiPostLoginSyncStatus,
} from "@/store/slices/auth-ui-slice";
import { withBrandOpacity, withThemeOpacity } from "@/styles/colors";

function resolveRedirectTo(value: string | null) {
  if (value?.startsWith("/")) {
    return value;
  }

  return "/home";
}

export function SignOutPageContent() {
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const redirectTo = resolveRedirectTo(searchParams.get("redirectTo"));
  const [signOutStage, setSignOutStage] = useState("Preparing secure handoff");

  useEffect(() => {
    dispatch(resetAuthUiState());
    dispatch(setAuthUiPostLoginSyncStatus("idle"));
    dispatch(setAuthUiFlowStatus("signing-out"));

    return () => {
      dispatch(resetAuthUiState());
    };
  }, [dispatch]);

  useEffect(() => {
    let cancelled = false;

    async function finishSignOut() {
      if (!cancelled) {
        setSignOutStage("Preparing logout handoff");
      }

      const fallbackLogoutUrl = new URL("/api/auth/keycloak/logout", window.location.origin);
      fallbackLogoutUrl.searchParams.set("redirectTo", redirectTo);

      let logoutTarget = fallbackLogoutUrl.toString();

      try {
        const prepareLogoutUrl = new URL("/api/auth/keycloak/logout", window.location.origin);
        prepareLogoutUrl.searchParams.set("redirectTo", redirectTo);
        prepareLogoutUrl.searchParams.set("mode", "prepare");

        const response = await fetch(prepareLogoutUrl.toString(), {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          credentials: "include",
        });

        if (response.ok) {
          const payload = await response.json().catch(() => null);

          if (
            payload
            && typeof payload === "object"
            && "logoutUrl" in payload
            && typeof payload.logoutUrl === "string"
            && payload.logoutUrl.trim().length > 0
          ) {
            logoutTarget = payload.logoutUrl.trim();
          }
        }
      } catch {
        logoutTarget = fallbackLogoutUrl.toString();
      }

      if (!cancelled) {
        setSignOutStage("Clearing local session");
      }

      try {
        await authClient.signOut();
      } catch (error) {
        console.error("Failed to clear Better Auth session during sign out", error);
      }

      if (cancelled) {
        return;
      }

      setSignOutStage("Redirecting securely");
      window.location.replace(logoutTarget);
    }

    const timeoutId = window.setTimeout(() => {
      void finishSignOut();
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [redirectTo]);

  return (
    <main className="min-h-screen grid"
      style={{
        placeItems: "center",
        padding: "32px 20px",
        background:
          `radial-gradient(circle at 50% 34%, ${withBrandOpacity("primary", 0.14)} 0%, transparent 32%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.98)} 0%, ${withThemeOpacity("surfaceStrong", 0.94)} 100%)`,
      }}
    >
      <MascotLoadingScene
        description="We're clearing your app session."
        status={signOutStage}
        tone="sign-out"
      />
    </main>
  );
}
