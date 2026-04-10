"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle, LockKeyhole, LogIn } from "lucide-react";
import { useEffect, useRef, useTransition } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { useTheme } from "@/hooks/useTheme";
import { signInWithKeycloak, authClient } from "@/lib/auth-client";
import {
  selectAuthUiErrorBanner,
  selectAuthUiIsBusy,
} from "@/store/selectors/auth-ui-selectors";
import {
  resetAuthUiState,
  setAuthUiErrorBanner,
  setAuthUiFlowStatus,
  setAuthUiPostLoginSyncStatus,
  setAuthUiRedirectTo,
} from "@/store/slices/auth-ui-slice";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";

function resolveAuthErrorBanner(
  error: string | null,
  errorReason: string | null,
  fallbackMessage: string,
) {
  if (errorReason === "authentication_expired") {
    return "Your last Keycloak login attempt expired, so please try signing in again.";
  }

  if (errorReason === "keycloak_unreachable") {
    return "A8S could not reach Keycloak in time, so please try signing in again in a moment.";
  }

  if (errorReason === "oauth_callback_failed") {
    return "Keycloak sign-in did not finish cleanly, so please restart the login flow.";
  }

  if (error) {
    return fallbackMessage;
  }

  return "If nothing happens after a moment, use the button below to restart the sign-in flow.";
}

export function SignInPageContent({
  initialRedirectTo = "/dashboard",
}: {
  initialRedirectTo?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const { messages } = useSiteI18n();
  const { theme } = useTheme();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [isSigningIn, startTransition] = useTransition();
  const redirectTo = searchParams.get("redirectTo") || initialRedirectTo;
  const error = searchParams.get("error");
  const errorReason = searchParams.get("reason");
  const isLightTheme = theme === "light";
  const authErrorBanner = useAppSelector(selectAuthUiErrorBanner);
  const reduxBusy = useAppSelector(selectAuthUiIsBusy);
  const isBusy = sessionPending || isSigningIn || reduxBusy;
  const providerHint = searchParams.get("providerHint");
  const hasStartedSignInRef = useRef(false);

  useEffect(() => {
    dispatch(setAuthUiRedirectTo(redirectTo));
  }, [dispatch, redirectTo]);

  useEffect(() => {
    if (sessionPending) {
      dispatch(setAuthUiFlowStatus("checking-session"));
      return;
    }

    if (session) {
      dispatch(setAuthUiFlowStatus("authenticated"));
      dispatch(setAuthUiPostLoginSyncStatus("ready"));
      dispatch(setAuthUiErrorBanner(null));
      return;
    }

    dispatch(setAuthUiPostLoginSyncStatus("idle"));
    dispatch(setAuthUiFlowStatus(error ? "error" : "idle"));
  }, [dispatch, error, session, sessionPending]);

  useEffect(() => {
    dispatch(
      setAuthUiErrorBanner(
        resolveAuthErrorBanner(
          error,
          errorReason,
          messages.auth.errorMessage,
        ),
      ),
    );
  }, [dispatch, error, errorReason, messages.auth.errorMessage]);

  useEffect(() => {
    if (session) {
      router.replace(redirectTo);
    }
  }, [redirectTo, router, session]);

  useEffect(() => {
    if (session || sessionPending || isSigningIn || error) {
      return;
    }

    if (hasStartedSignInRef.current) {
      return;
    }

    hasStartedSignInRef.current = true;
    startTransition(async () => {
      dispatch(setAuthUiFlowStatus("signing-in"));
      dispatch(setAuthUiErrorBanner(null));
      await signInWithKeycloak(
        redirectTo,
        providerHint === "github" || providerHint === "gitlab"
          ? providerHint
          : undefined,
      );
    });
  }, [dispatch, error, isSigningIn, providerHint, redirectTo, session, sessionPending]);

  useEffect(() => () => {
    dispatch(resetAuthUiState());
  }, [dispatch]);

  const handleSignIn = () => {
    startTransition(async () => {
      dispatch(setAuthUiFlowStatus("signing-in"));
      dispatch(setAuthUiErrorBanner(null));
      await signInWithKeycloak(
        redirectTo,
        providerHint === "github" || providerHint === "gitlab"
          ? providerHint
          : undefined,
      );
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
          <LockKeyhole size={24} />
        </div>

        <div style={{ display: "grid", gap: 10, justifyItems: "center" }}>
          <h1
            style={{
              ...typography.display,
              fontSize: "clamp(1.8rem, 5vw, 2.6rem)",
              lineHeight: 0.96,
              color: themeColors.text,
            }}
          >
            {error ? "Sign in needs another try" : "Redirecting to sign in"}
          </h1>
          <p
            style={{
              ...typography.body,
              margin: 0,
              maxWidth: 420,
              color: withThemeOpacity("text", 0.72),
            }}
          >
            {error
              ? "The secure login flow did not finish cleanly, so you can restart it here."
              : "A8S is sending you to Keycloak now so you can continue securely."}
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
          {error && !authErrorBanner ? (
            <LocalizedText text={messages.auth.errorMessage} />
          ) : (
            authErrorBanner
          )}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
          {error ? (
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
              Try sign in again
            </button>
          ) : (
            <div
              style={{
                minHeight: 48,
                padding: "0 20px",
                borderRadius: "var(--radius-lg)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                background: isLightTheme
                  ? withThemeOpacity("surfaceStrong", 0.64)
                  : withThemeOpacity("surface", 0.18),
                border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.14)}`,
                color: themeColors.text,
                ...typography.button,
              }}
            >
              <LoaderCircle size={18} className="animate-spin" />
              Opening Keycloak...
            </div>
          )}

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
