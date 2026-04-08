"use client";

import { LoaderCircle, LogOut } from "lucide-react";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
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
  const redirectTo = resolveRedirectTo(searchParams.get("redirectTo"));

  useEffect(() => {
    const logoutUrl = new URL("/api/auth/keycloak/logout", window.location.origin);
    logoutUrl.searchParams.set("redirectTo", redirectTo);

    const timeoutId = window.setTimeout(() => {
      window.location.replace(logoutUrl.toString());
    }, 120);

    return () => {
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
          }}
        >
          <LoaderCircle size={18} className="animate-spin" />
          Please wait...
        </div>
      </section>
    </main>
  );
}
