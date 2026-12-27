"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, LogIn, UserPlus, XCircle } from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

const AUTH_REGISTER_URL =
  process.env.NEXT_PUBLIC_AUTH_REGISTER_URL || "https://auth.seang.shop/register";

function AcceptInvitationContent() {
  const { t } = useDashboardI18n();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [status, setStatus] = useState<"loading" | "auth_required" | "success" | "error">("loading");
  const [message, setMessage] = useState<string>("Accepting workspace invitation...");
  const [workspaceName, setWorkspaceName] = useState<string>("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing invitation token.");
      return;
    }

    fetch(`/api/workspaces/invitations/${encodeURIComponent(token)}/accept`, {
      method: "POST",
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          if (typeof window !== "undefined") {
            window.localStorage.setItem("a8s_pending_invite_token", token);
          }
          setStatus("auth_required");
          setMessage("Sign in or create an account to accept this workspace invitation.");
          return;
        }
        if (!res.ok) {
          throw new Error(data.message || `Failed to accept invitation (HTTP ${res.status})`);
        }
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("a8s_pending_invite_token");
          if (data.workspaceId) {
            window.localStorage.setItem("a8s_active_workspace_id", data.workspaceId);
          }
        }
        setWorkspaceName(data.workspaceName || "Team Workspace");
        setMessage(data.message || "You have joined the workspace!");
        setStatus("success");
      })
      .catch((err: unknown) => {
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Failed to accept invitation.");
      });
  }, [token]);

  const signInHref = `/sign-in?redirectTo=${encodeURIComponent(`/invitations/accept?token=${token}`)}`;

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md a8s-glass-card rounded-2xl p-8 text-center space-y-4">
        {status === "loading" && (
          <>
            <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
            <h1 className="text-lg font-semibold text-content">{t("Joining Workspace...")}</h1>
            <p className="text-sm text-muted">{t(message)}</p>
          </>
        )}
        {status === "auth_required" && (
          <>
            <LogIn className="h-10 w-10 text-primary mx-auto" />
            <h1 className="text-lg font-semibold text-content">{t("Sign In to Join Workspace")}</h1>
            <p className="text-sm text-soft">{t(message)}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Link
                href={signInHref}
                className="a8s-btn-primary px-4 py-2 text-[13px] no-underline"
              >
                <LogIn className="h-4 w-4" />
                {t("Log In")}
              </Link>
              <a
                href={AUTH_REGISTER_URL}
                className="a8s-btn-glass px-4 py-2 text-[13px] no-underline"
              >
                <UserPlus className="h-4 w-4" />
                {t("Create Account")}
              </a>
            </div>
            <p className="text-xs text-muted pt-1">
              {t("After creating an account and signing in, your invitation will be accepted automatically.")}
            </p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle2 className="h-10 w-10 text-emerald-700 dark:text-emerald-300 mx-auto" />
            <h1 className="text-lg font-semibold text-content">{t("Welcome to")}{" "}{workspaceName}</h1>
            <p className="text-sm text-soft">{t(message)}</p>
            <Link
              href="/team"
              className="a8s-btn-primary px-4 py-2 text-[13px] no-underline"
            >
              {t("Open Workspace Team")}
            </Link>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle className="h-10 w-10 text-rose-700 dark:text-rose-300 mx-auto" />
            <h1 className="text-lg font-semibold text-content">{t("Invitation Error")}</h1>
            <p className="text-sm text-rose-700 dark:text-rose-300">{t(message)}</p>
            <Link
              href="/"
              className="a8s-btn-glass px-4 py-2 text-[13px] no-underline"
            >
              {t("Back to Dashboard")}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function AcceptInvitationPage() {
  const { t } = useDashboardI18n();
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">{t("Loading invitation...")}</div>}>
      <AcceptInvitationContent />
    </Suspense>
  );
}
