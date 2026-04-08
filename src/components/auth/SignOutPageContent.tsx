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
import {
  brandGradients,
  withBrandOpacity,
  withThemeOpacity,
  themeColors,
} from "@/styles/colors";
import { typography } from "@/styles/typography";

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
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "32px 20px",
        background:
          `radial-gradient(circle at top, ${withBrandOpacity("primary", 0.18)} 0%, transparent 34%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${withThemeOpacity("surfaceStrong", 0.9)} 100%)`,
      }}
    >
      <section
        style={{
          width: "min(100%, 460px)",
          padding: "32px",
          borderRadius: "32px",
          border: `1px solid ${withBrandOpacity("primary", 0.2)}`,
          background: `linear-gradient(160deg, ${withThemeOpacity("surface", 0.98)} 0%, ${withThemeOpacity("surfaceStrong", 0.92)} 100%)`,
          boxShadow: `0 30px 90px ${withThemeOpacity("shadow", 0.12)}`,
          display: "grid",
          gap: 18,
          textAlign: "center",
          justifyItems: "center",
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 18,
            display: "grid",
            placeItems: "center",
            color: "#ffffff",
            background: brandGradients.diagonal,
            boxShadow: `0 12px 30px ${withBrandOpacity("primary", 0.24)}`,
          }}
        >
          <LogOut size={24} />
        </div>

        <div style={{ display: "grid", gap: 10 }}>
          <span
            style={{
              ...typography.caption,
              margin: 0,
              color: withBrandOpacity("primary", 0.86),
              textTransform: "uppercase",
              letterSpacing: "0.34em",
              paddingLeft: "0.34em",
            }}
          >
            Sign Out
          </span>
          <h1
            style={{
              ...typography.display,
              fontSize: "clamp(1.8rem, 5vw, 2.6rem)",
              lineHeight: 0.96,
              color: themeColors.text,
              margin: 0,
            }}
          >
            Signing you out
          </h1>
          <p
            style={{
              ...typography.body,
              margin: 0,
              color: withThemeOpacity("text", 0.72),
              maxWidth: 360,
            }}
          >
            We&apos;re clearing your app session and finishing secure sign-out.
          </p>
        </div>

        <div
          style={{
            minHeight: 48,
            padding: "0 20px",
            borderRadius: "var(--radius-lg)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            background: withThemeOpacity("surfaceStrong", 0.64),
            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
            color: themeColors.text,
            ...typography.button,
            textTransform: "uppercase",
            letterSpacing: "0.28em",
            paddingLeft: 24,
          }}
        >
          <LoaderCircle size={18} className="animate-spin" />
          Signing Out
        </div>
      </section>
    </main>
  );
}
