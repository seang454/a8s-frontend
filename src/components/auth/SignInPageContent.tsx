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
import { announceAppTransition } from "@/lib/app-transition-events";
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
import { brandGradients, withBrandOpacity, withThemeOpacity } from "@/styles/colors";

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
      if (redirectTo.startsWith("/dashboard")) {
        announceAppTransition("dashboard");
      }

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
    <main className="min-h-screen grid"
      style={{
        placeItems: "center",
        padding: "32px 20px",
        background: isLightTheme
          ? `radial-gradient(circle at top, ${withBrandOpacity("primary", 0.18)} 0%, transparent 34%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${withThemeOpacity("surfaceStrong", 0.9)} 100%)`
          : `radial-gradient(circle at top, ${withBrandOpacity("primary", 0.2)} 0%, transparent 30%), linear-gradient(180deg, ${withThemeOpacity("background", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.9)} 100%)`,
      }}
    >
      <section className="w-[min(100%,540px)] p-8 rounded-8 grid gap-5 text-center justify-items-center"
        style={{
          borderRadius: "24px",
          letterSpacing: "0.05em",
          border: `1px solid ${withBrandOpacity("primary", isLightTheme ? 0.2 : 0.24)}`,
          background: isLightTheme
            ? `linear-gradient(160deg, ${withThemeOpacity("surface", 0.98)} 0%, ${withThemeOpacity("surfaceStrong", 0.92)} 100%)`
            : `linear-gradient(160deg, ${withThemeOpacity("surface", 0.2)} 0%, ${withThemeOpacity("surfaceStrong", 0.4)} 100%)`,
          boxShadow: isLightTheme
            ? `0 30px 90px ${withThemeOpacity("shadow", 0.12)}`
            : `0 30px 90px ${withThemeOpacity("shadow", 0.3)}`,
        }}
      >
        <div className="w-14 h-14 rounded-4.5 grid"
          style={{
            placeItems: "center",
            color: "#ffffff",
            background: brandGradients.diagonal,
            boxShadow: `0 12px 30px ${withBrandOpacity("primary", 0.24)}`,
            borderRadius: "24px",
            letterSpacing: "0.05em",
          }}
        >
          <LockKeyhole size={24} />
        </div>

        <div className="grid gap-2.5 justify-items-center">
          <h1 className="type-display text-content"
            style={{
              fontSize: "clamp(1.8rem, 5vw, 2.6rem)",
              lineHeight: 0.96,
            }}
          >
            <LocalizedText
              text={error ? "Sign in needs another try" : messages.auth.title}
            />
          </h1>
          <p className="type-body m-0 max-w-105"
            style={{
              color: withThemeOpacity("text", 0.72),
            }}
          >
            <LocalizedText
              text={
                error
                  ? "The secure login flow did not finish cleanly, so you can restart it here."
                  : messages.auth.description
              }
            />
          </p>
        </div>

        <div className="rounded-5 type-body-sm"
          style={{
            padding: "16px 18px",
            border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.14)}`,
            background: isLightTheme
              ? withThemeOpacity("surfaceStrong", 0.56)
              : withThemeOpacity("text", 0.04),
            color: withThemeOpacity("text", 0.72),
            borderRadius: "24px",
            letterSpacing: "0.05em",
          }}
        >
          {error && !authErrorBanner ? (
            <LocalizedText text={messages.auth.errorMessage} />
          ) : (
            authErrorBanner ? <LocalizedText text={authErrorBanner} /> : null
          )}
        </div>

        <div className="flex flex-wrap gap-3 justify-center">
          {error ? (
            <button className="min-h-12 inline-flex items-center justify-center gap-2.5 type-button weight-bold"
              type="button"
              onClick={handleSignIn}
              disabled={isBusy}
              style={{
                padding: "0 20px",
                borderRadius: "24px",
                letterSpacing: "0.05em",
                border: "none",
                background: brandGradients.diagonal,
                color: "#ffffff",
                cursor: isBusy ? "wait" : "pointer",
                opacity: isBusy ? 0.84 : 1,
              }}
            >
              {isBusy ? <LoaderCircle size={18} className="animate-spin" /> : <LogIn size={18} />}
              <LocalizedText text={messages.auth.continueWithKeycloak} />
            </button>
          ) : (
            <div className="min-h-12 inline-flex items-center justify-center gap-2.5 text-content type-button"
              style={{
                padding: "0 20px",
                borderRadius: "24px",
                letterSpacing: "0.05em",
                background: isLightTheme
                  ? withThemeOpacity("surfaceStrong", 0.64)
                  : withThemeOpacity("surface", 0.18),
                border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.14)}`,
              }}
            >
              <LoaderCircle size={18} className="animate-spin" />
              <LocalizedText text="Opening Keycloak..." />
            </div>
          )}

          <Link className="min-h-12 inline-flex items-center justify-center no-underline text-primary type-button"
            href="/home"
            style={{
              padding: "0 18px",
              borderRadius: "24px",
              letterSpacing: "0.05em",
              border: `1px solid ${withBrandOpacity("primary", 0.38)}`,
              background: isLightTheme
                ? withThemeOpacity("surface", 0.94)
                : withThemeOpacity("surface", 0.16),
            }}
          >
            <LocalizedText text={messages.auth.returnHome} />
          </Link>
        </div>
      </section>
    </main>
  );
}
