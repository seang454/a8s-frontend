"use client";

import { LoaderCircle, LogOut } from "lucide-react";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import {
  resetAuthUiState,
  setAuthUiFlowStatus,
  setAuthUiPostLoginSyncStatus,
} from "@/store/slices/auth-ui-slice";
import { brandGradients, withBrandOpacity, withThemeOpacity } from "@/styles/colors";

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

      try {
        await authClient.signOut();
      } catch (error) {
        console.error("Failed to clear Better Auth session during sign out", error);
      }

      if (cancelled) {
        return;
      }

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
          `radial-gradient(circle at top, ${withBrandOpacity("primary", 0.18)} 0%, transparent 34%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${withThemeOpacity("surfaceStrong", 0.9)} 100%)`,
      }}
    >
      <section className="w-[min(100%,460px)] p-8 rounded-[32px] grid gap-4.5 text-center justify-items-center"
        style={{
          border: `1px solid ${withBrandOpacity("primary", 0.2)}`,
          background: `linear-gradient(160deg, ${withThemeOpacity("surface", 0.98)} 0%, ${withThemeOpacity("surfaceStrong", 0.92)} 100%)`,
          boxShadow: `0 30px 90px ${withThemeOpacity("shadow", 0.12)}`,
        }}
      >
        <div className="w-14 h-14 rounded-[18px] grid"
          style={{
            placeItems: "center",
            color: "#ffffff",
            background: brandGradients.diagonal,
            boxShadow: `0 12px 30px ${withBrandOpacity("primary", 0.24)}`,
          }}
        >
          <LogOut size={24} />
        </div>

        <div className="grid gap-2.5">
          <span className="type-caption m-0 uppercase"
            style={{
              color: withBrandOpacity("primary", 0.86),
              letterSpacing: "0.34em",
              paddingLeft: "0.34em",
            }}
          >
            Sign Out
          </span>
          <h1 className="type-display text-content m-0"
            style={{
              fontSize: "clamp(1.8rem, 5vw, 2.6rem)",
              lineHeight: 0.96,
            }}
          >
            Signing you out
          </h1>
          <p className="type-body m-0 max-w-[360px]"
            style={{
              color: withThemeOpacity("text", 0.72),
            }}
          >
            We&apos;re clearing your app session and finishing secure sign-out.
          </p>
        </div>

        <div className="min-h-12 inline-flex items-center justify-center gap-2.5 text-content type-button uppercase pl-6"
          style={{
            padding: "0 20px",
            borderRadius: "var(--radius-lg)",
            background: withThemeOpacity("surfaceStrong", 0.64),
            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
            letterSpacing: "0.28em",
          }}
        >
          <LoaderCircle size={18} className="animate-spin" />
          Signing Out
        </div>
      </section>
    </main>
  );
}
