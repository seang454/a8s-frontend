"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MascotLoadingScene } from "@/components/loading/MascotLoadingScene";
import { signOutCompletely } from "@/lib/auth-client";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import {
  resetAuthUiState,
  setAuthUiFlowStatus,
  setAuthUiPostLoginSyncStatus,
} from "@/store/slices/auth-ui-slice";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

function resolveRedirectTo(value: string | null) {
  if (value?.startsWith("/")) {
    return value;
  }

  return "/home";
}

export function SignOutPageContent() {
  const { t } = useDashboardI18n();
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
        setSignOutStage("Redirecting securely");
      }

      await signOutCompletely(redirectTo);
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
          "var(--app-background)",
      }}
    >
      <MascotLoadingScene
        description={t("We're clearing your app session.")}
        status={signOutStage}
        tone="sign-out"
      />
    </main>
  );
}
