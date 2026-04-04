"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle, LockKeyhole, LogIn } from "lucide-react";
import { useEffect, useTransition } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { useTheme } from "@/hooks/useTheme";
import { signInWithKeycloak, authClient } from "@/lib/auth-client";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";

export function SignInPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { messages } = useSiteI18n();
  const { theme } = useTheme();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [isSigningIn, startTransition] = useTransition();
  const redirectTo = searchParams.get("redirectTo") || "/dashboard";
  const error = searchParams.get("error");
  const isLightTheme = theme === "light";
  const isBusy = sessionPending || isSigningIn;

  useEffect(() => {
    if (session) {
      router.replace(redirectTo);
    }
  }, [redirectTo, router, session]);

  const handleSignIn = () => {
    startTransition(async () => {
      await signInWithKeycloak(redirectTo);
    });
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "32px 20px",
        background: isLightTheme
          ? `radial-gradient(circle at top, ${withBrandOpacity("primary", 0.18)} 0%, transparent 34%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${withThemeOpacity("surfaceStrong", 0.9)} 100%)`
          : `radial-gradient(circle at top, ${withBrandOpacity("primary", 0.2)} 0%, transparent 30%), linear-gradient(180deg, ${withThemeOpacity("background", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.9)} 100%)`,
      }}
    >
      <section
        style={{
          width: "min(100%, 540px)",
          padding: "32px",
          borderRadius: "32px",
          border: `1px solid ${withBrandOpacity("primary", isLightTheme ? 0.2 : 0.24)}`,
          background: isLightTheme
            ? `linear-gradient(160deg, ${withThemeOpacity("surface", 0.98)} 0%, ${withThemeOpacity("surfaceStrong", 0.92)} 100%)`
            : `linear-gradient(160deg, ${withThemeOpacity("surface", 0.2)} 0%, ${withThemeOpacity("surfaceStrong", 0.4)} 100%)`,
          boxShadow: isLightTheme
            ? `0 30px 90px ${withThemeOpacity("shadow", 0.12)}`
            : `0 30px 90px ${withThemeOpacity("shadow", 0.3)}`,
          display: "grid",
          gap: 20,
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
          <LockKeyhole size={24} />
        </div>

        <div style={{ display: "grid", gap: 10 }}>
          <h1
            style={{
              ...typography.display,
              fontSize: "clamp(2rem, 5vw, 2.8rem)",
              lineHeight: 0.96,
              color: themeColors.text,
            }}
          >
            <LocalizedText text={messages.auth.title} />
          </h1>
          <p
            style={{
              ...typography.body,
              margin: 0,
              color: withThemeOpacity("text", 0.72),
            }}
          >
            <LocalizedText text={messages.auth.description} />
          </p>
        </div>

        <div
          style={{
            padding: "16px 18px",
            borderRadius: 20,
            border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.14)}`,
            background: isLightTheme
              ? withThemeOpacity("surfaceStrong", 0.56)
              : withThemeOpacity("text", 0.04),
            color: withThemeOpacity("text", 0.72),
            ...typography.bodySm,
          }}
        >
          {session ? (
            <LocalizedText text={messages.auth.signedInRedirecting} />
          ) : error ? (
            <LocalizedText text={messages.auth.errorMessage} />
          ) : (
            "Keycloak will handle sign-in securely and return you to the protected dashboard."
          )}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <button
            type="button"
            onClick={handleSignIn}
            disabled={isBusy}
            style={{
              minHeight: 48,
              padding: "0 20px",
              borderRadius: "var(--radius-lg)",
              border: "none",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              background: brandGradients.diagonal,
              color: "#ffffff",
              ...typography.button,
              fontWeight: fontWeights.bold,
              cursor: isBusy ? "wait" : "pointer",
              opacity: isBusy ? 0.84 : 1,
            }}
          >
            {isBusy ? <LoaderCircle size={18} className="animate-spin" /> : <LogIn size={18} />}
            <LocalizedText text={messages.auth.continueWithKeycloak} />
          </button>

          <Link
            href="/home"
            style={{
              minHeight: 48,
              padding: "0 18px",
              borderRadius: "var(--radius-lg)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              textDecoration: "none",
              border: `1px solid ${withBrandOpacity("primary", 0.38)}`,
              background: isLightTheme
                ? withThemeOpacity("surface", 0.94)
                : withThemeOpacity("surface", 0.16),
              color: brandColors.primary,
              ...typography.button,
            }}
          >
            <LocalizedText text={messages.auth.returnHome} />
          </Link>
        </div>
      </section>
    </main>
  );
}
