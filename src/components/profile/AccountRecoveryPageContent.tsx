"use client";

import { LogOut, RefreshCcw, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useTheme } from "@/hooks/useTheme";
import { signInWithKeycloak, signOutCompletely } from "@/lib/auth-client";
import { reactivateCurrentProfileAccount } from "@/lib/profile-client";
import {
  brandGradients,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";

type AccountRecoveryPageContentProps = {
  daysUntilDeletion: number;
  displayName: string;
  email: string;
  redirectTo: string;
  scheduledDeletionAt: string | null;
};

function formatScheduledDeletion(value: string | null) {
  if (!value) {
    return "Not available";
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(parsedDate);
}

function buildRecoveryCallbackPath(redirectTo: string) {
  const params = new URLSearchParams({
    redirectTo,
  });

  return `/account-recovery?${params.toString()}`;
}

export function AccountRecoveryPageContent({
  daysUntilDeletion,
  displayName,
  email,
  redirectTo,
  scheduledDeletionAt,
}: AccountRecoveryPageContentProps) {
  const router = useRouter();
  const { theme } = useTheme();
  const isLightTheme = theme === "light";
  const [isRecovering, setIsRecovering] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const scheduledDeletionLabel = useMemo(
    () => formatScheduledDeletion(scheduledDeletionAt),
    [scheduledDeletionAt],
  );
  const recoveryWindowLabel = daysUntilDeletion === 1
    ? "1 day left before permanent deletion"
    : `${daysUntilDeletion} days left before permanent deletion`;

  async function handleRecover() {
    setIsRecovering(true);
    setFeedback(null);

    const result = await reactivateCurrentProfileAccount();

    if (!result.ok) {
      if (result.status === 401) {
        await signInWithKeycloak(buildRecoveryCallbackPath(redirectTo));
        return;
      }

      setFeedback(result.message || "Failed to recover this account.");
      setIsRecovering(false);
      return;
    }

    router.replace(redirectTo);
    router.refresh();
  }

  async function handleSignOut() {
    await signOutCompletely("/home");
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "32px 20px",
        background: isLightTheme
          ? `radial-gradient(circle at top, ${withBrandOpacity("primary", 0.16)} 0%, transparent 34%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${withThemeOpacity("surfaceStrong", 0.9)} 100%)`
          : `radial-gradient(circle at top, ${withBrandOpacity("primary", 0.18)} 0%, transparent 30%), linear-gradient(180deg, ${withThemeOpacity("background", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.9)} 100%)`,
      }}
    >
      <section
        style={{
          width: "min(100%, 680px)",
          padding: "32px",
          borderRadius: 32,
          border: `1px solid ${withBrandOpacity("primary", isLightTheme ? 0.2 : 0.24)}`,
          background: isLightTheme
            ? `linear-gradient(160deg, ${withThemeOpacity("surface", 0.98)} 0%, ${withThemeOpacity("surfaceStrong", 0.92)} 100%)`
            : `linear-gradient(160deg, ${withThemeOpacity("surface", 0.2)} 0%, ${withThemeOpacity("surfaceStrong", 0.4)} 100%)`,
          boxShadow: isLightTheme
            ? `0 30px 90px ${withThemeOpacity("shadow", 0.12)}`
            : `0 30px 90px ${withThemeOpacity("shadow", 0.3)}`,
          display: "grid",
          gap: 24,
        }}
      >
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: 20,
            display: "grid",
            placeItems: "center",
            color: "#ffffff",
            background: brandGradients.diagonal,
            boxShadow: `0 14px 34px ${withBrandOpacity("primary", 0.24)}`,
          }}
        >
          <ShieldAlert size={28} />
        </div>

        <div style={{ display: "grid", gap: 10 }}>
          <span
            style={{
              ...typography.eyebrow,
              color: withBrandOpacity("primary", isLightTheme ? 0.88 : 0.94),
            }}
          >
            Account recovery
          </span>
          <h1
            style={{
              ...typography.display,
              margin: 0,
              fontSize: "clamp(2rem, 4.4vw, 3rem)",
              lineHeight: 0.96,
            }}
          >
            Recover this account?
          </h1>
          <p
            style={{
              ...typography.body,
              margin: 0,
              maxWidth: 560,
              color: withThemeOpacity("text", 0.74),
            }}
          >
            {displayName || email || "This account"} is currently deactivated. If you want to keep
            using it, recover it now. If not, we will permanently delete it after the 30-day grace
            period.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gap: 14,
            padding: "18px 20px",
            borderRadius: 24,
            border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.16)}`,
            background: isLightTheme
              ? withThemeOpacity("surfaceStrong", 0.56)
              : withThemeOpacity("text", 0.04),
          }}
        >
          <div style={{ display: "grid", gap: 4 }}>
            <p
              style={{
                ...typography.bodyStrong,
                margin: 0,
              }}
            >
              {recoveryWindowLabel}
            </p>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: withThemeOpacity("text", 0.7),
              }}
            >
              Scheduled permanent deletion: {scheduledDeletionLabel}
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gap: 10,
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            }}
          >
            <div
              style={{
                padding: "14px 16px",
                borderRadius: 20,
                background: withThemeOpacity("text", isLightTheme ? 0.04 : 0.05),
              }}
            >
              <p style={{ ...typography.caption, margin: 0, color: withThemeOpacity("text", 0.58) }}>
                Account
              </p>
              <p style={{ ...typography.bodyStrong, margin: "4px 0 0" }}>
                {displayName || "A8S User"}
              </p>
            </div>
            <div
              style={{
                padding: "14px 16px",
                borderRadius: 20,
                background: withThemeOpacity("text", isLightTheme ? 0.04 : 0.05),
              }}
            >
              <p style={{ ...typography.caption, margin: 0, color: withThemeOpacity("text", 0.58) }}>
                Email
              </p>
              <p style={{ ...typography.bodyStrong, margin: "4px 0 0", wordBreak: "break-word" }}>
                {email || "No email available"}
              </p>
            </div>
          </div>
        </div>

        {feedback ? (
          <div
            style={{
              padding: "14px 16px",
              borderRadius: 18,
              border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
              background: withBrandOpacity("primary", 0.1),
              color: withThemeOpacity("text", 0.86),
              ...typography.bodySm,
            }}
          >
            {feedback}
          </div>
        ) : null}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            alignItems: "center",
          }}
        >
          <button
            type="button"
            onClick={() => void handleRecover()}
            disabled={isRecovering}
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
              cursor: isRecovering ? "wait" : "pointer",
              opacity: isRecovering ? 0.84 : 1,
            }}
          >
            <RefreshCcw size={18} />
            {isRecovering ? "Recovering..." : "Recover account"}
          </button>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={isRecovering}
            style={{
              minHeight: 48,
              padding: "0 20px",
              borderRadius: "var(--radius-lg)",
              border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.1 : 0.18)}`,
              background: "transparent",
              color: withThemeOpacity("text", 0.82),
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              ...typography.button,
              cursor: isRecovering ? "not-allowed" : "pointer",
              opacity: isRecovering ? 0.7 : 1,
            }}
          >
            <LogOut size={18} />
            Sign out for now
          </button>
        </div>
      </section>
    </main>
  );
}
