"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, LoaderCircle, LockKeyhole, LogIn } from "lucide-react";
import { useEffect, useRef, useTransition } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useSiteI18n } from "@/hooks/useSiteI18n";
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

function resolveAuthErrorBanner(
  error: string | null,
  errorReason: string | null,
  fallbackMessage: string,
) {
  if (errorReason === "authentication_expired") {
    return "Your last IAM login attempt expired, so please try signing in again.";
  }

  if (errorReason === "keycloak_unreachable" || errorReason === "iam_unreachable") {
    return "A8S could not reach IAM Service in time, so please try signing in again in a moment.";
  }

  if (errorReason === "oauth_callback_failed") {
    return "IAM sign-in did not finish cleanly, so please restart the login flow.";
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
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [isSigningIn, startTransition] = useTransition();
  const redirectTo = searchParams.get("redirectTo") || initialRedirectTo;
  const error = searchParams.get("error");
  const errorReason = searchParams.get("reason");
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

  const bannerText = error
    ? authErrorBanner || messages.auth.errorMessage
    : authErrorBanner;

  return (
    <main className="grid min-h-screen w-full place-items-center px-5 py-8">
      <section className="a8s-glass-card grid w-full max-w-[460px] justify-items-center gap-5 rounded-[24px] p-8 text-center">
        <div className="grid justify-items-center gap-3">
          <div className="grid h-13 w-13 place-items-center rounded-2xl bg-primary text-white shadow-md">
            <LockKeyhole size={22} />
          </div>
          <span className="inline-flex h-6 items-center rounded-full border border-primary/20 bg-primary/10 px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
            A8S Identity
          </span>
        </div>

        <div className="grid gap-2">
          <h1 className="m-0 text-[24px] font-extrabold leading-snug tracking-[-0.02em] text-content">
            <LocalizedText
              text={error ? "Sign in needs another try" : messages.auth.title}
            />
          </h1>
          <p className="m-0 max-w-sm text-sm leading-relaxed text-muted">
            <LocalizedText
              text={
                error
                  ? "The secure login flow did not finish cleanly, so you can restart it below."
                  : messages.auth.description
              }
            />
          </p>
        </div>

        {bannerText ? (
          <div
            className={`flex w-full items-start gap-2.5 rounded-[14px] px-4 py-3 text-left text-xs leading-relaxed ${
              error
                ? "border border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-400"
                : "a8s-glass-subcard text-muted"
            }`}
          >
            {error ? <AlertCircle size={15} className="mt-0.5 shrink-0" /> : null}
            <span>
              <LocalizedText text={bannerText} />
            </span>
          </div>
        ) : null}

        <div className="flex w-full flex-wrap items-center justify-center gap-2.5 pt-1">
          {error ? (
            <button
              type="button"
              onClick={handleSignIn}
              disabled={isBusy}
              className="a8s-btn-primary h-10 px-5 text-sm font-semibold disabled:cursor-wait disabled:opacity-75"
            >
              {isBusy ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <LogIn size={15} />
              )}
              <LocalizedText text={messages.auth.continueWithKeycloak} />
            </button>
          ) : (
            <div className="a8s-btn-primary pointer-events-none h-10 px-5 text-sm font-semibold opacity-95">
              <LoaderCircle size={15} className="animate-spin" />
              <LocalizedText text="Opening IAM Service..." />
            </div>
          )}

          <Link
            href="/home"
            className="a8s-btn-glass h-10 px-5 text-sm font-semibold no-underline"
          >
            <ArrowLeft size={14} />
            <LocalizedText text={messages.auth.returnHome} />
          </Link>
        </div>
      </section>
    </main>
  );
}
