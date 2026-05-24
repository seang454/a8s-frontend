"use client";

import { LogOut, RefreshCcw, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";
import { signInWithKeycloak, signOutCompletely } from "@/lib/auth-client";
import { getSidebarCopy } from "@/lib/i18n/sidebarCopy";
import { reactivateCurrentProfileAccount } from "@/lib/profile-client";
import {
  brandGradients,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { borderRadius } from "@/styles/border";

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
  const { locale } = useLocale();
  const { theme } = useTheme();
  const sidebarCopy = getSidebarCopy(locale);
  const isLightTheme = theme === "light";
  const [isRecovering, setIsRecovering] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const accountDisplayName = displayName || sidebarCopy.common.a8sUser;
  const accountEmail = email || sidebarCopy.common.signedInUser;
  const scheduledDeletionLabel = useMemo(
    () => formatScheduledDeletion(scheduledDeletionAt),
    [scheduledDeletionAt],
  );
  const recoveryWindowLabel =
    daysUntilDeletion === 1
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
      className="min-h-screen grid"
      style={{
        placeItems: "center",
        padding: "32px 20px",
        background: isLightTheme
          ? `radial-gradient(circle at top, ${withBrandOpacity("primary", 0.16)} 0%, transparent 34%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.96)} 0%, ${withThemeOpacity("surfaceStrong", 0.9)} 100%)`
          : `radial-gradient(circle at top, ${withBrandOpacity("primary", 0.18)} 0%, transparent 30%), linear-gradient(180deg, ${withThemeOpacity("background", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.9)} 100%)`,
      }}
    >
      <section
        className="w-[min(100%,680px)] p-8 grid gap-6"
        style={{
          borderRadius: borderRadius.xl || "24px",
          border: `1px solid ${withBrandOpacity("primary", isLightTheme ? 0.2 : 0.24)}`,
          background: isLightTheme
            ? `linear-gradient(160deg, ${withThemeOpacity("surface", 0.98)} 0%, ${withThemeOpacity("surfaceStrong", 0.92)} 100%)`
            : `linear-gradient(160deg, ${withThemeOpacity("surface", 0.2)} 0%, ${withThemeOpacity("surfaceStrong", 0.4)} 100%)`,
          boxShadow: isLightTheme
            ? `0 30px 90px ${withThemeOpacity("shadow", 0.12)}`
            : `0 30px 90px ${withThemeOpacity("shadow", 0.3)}`,
        }}
      >
        <div
          className="w-15 h-15 rounded-5 grid"
          style={{
            placeItems: "center",
            color: "#ffffff",
            background: brandGradients.diagonal,
            boxShadow: `0 14px 34px ${withBrandOpacity("primary", 0.24)}`,
          }}
        >
          <ShieldAlert size={28} />
        </div>

        <div className="grid gap-2.5">
          <span
            className="type-eyebrow"
            style={{
              color: withBrandOpacity("primary", isLightTheme ? 0.88 : 0.94),
            }}
          >
            <LocalizedText text="Account recovery" />
          </span>
          <h1
            className="type-display m-0"
            style={{
              fontSize: "clamp(2rem, 4.4vw, 3rem)",
              lineHeight: 0.96,
              letterSpacing: "-0.02em",
            }}
          >
            <LocalizedText text="Recover this account?" />
          </h1>
          <p
            className="type-body m-0 max-w-140"
            style={{
              color: withThemeOpacity("text", 0.74),
            }}
          >
            <LocalizedText
              text={`${accountDisplayName || accountEmail} is currently deactivated. If you want to keep using it, recover it now. If not, we will permanently delete it after the 30-day grace period.`}
            />
          </p>
        </div>

        <div
          className="grid gap-3.5"
          style={{
            padding: "18px 20px",
            borderRadius: borderRadius.lg || "16px",
            border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.08 : 0.16)}`,
            background: isLightTheme
              ? withThemeOpacity("surfaceStrong", 0.56)
              : withThemeOpacity("text", 0.04),
          }}
        >
          <div className="grid gap-1">
            <p className="type-body-strong m-0">
              <LocalizedText text={recoveryWindowLabel} />
            </p>
            <p
              className="type-body-sm m-0"
              style={{
                color: withThemeOpacity("text", 0.7),
              }}
            >
              <LocalizedText
                text={`Scheduled permanent deletion: ${scheduledDeletionLabel}`}
              />
            </p>
          </div>

          <div
            className="grid gap-2.5"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            }}
          >
            <div
              style={{
                padding: "14px 16px",
                borderRadius: borderRadius.md || "12px",
                background: withThemeOpacity(
                  "text",
                  isLightTheme ? 0.04 : 0.05,
                ),
              }}
            >
              <p
                className="type-caption m-0"
                style={{
                  color: withThemeOpacity("text", 0.58),
                }}
              >
                <LocalizedText text="Account" />
              </p>
              <p
                className="type-body-strong"
                style={{
                  margin: "4px 0 0",
                }}
              >
                <LocalizedText text={accountDisplayName} />
              </p>
            </div>
            <div
              style={{
                padding: "14px 16px",
                borderRadius: borderRadius.md || "12px",
                background: withThemeOpacity(
                  "text",
                  isLightTheme ? 0.04 : 0.05,
                ),
              }}
            >
              <p
                className="type-caption m-0"
                style={{
                  color: withThemeOpacity("text", 0.58),
                }}
              >
                <LocalizedText text="Email" />
              </p>
              <p
                className="type-body-strong"
                style={{
                  margin: "4px 0 0",
                  wordBreak: "break-word",
                }}
              >
                <LocalizedText text={accountEmail} />
              </p>
            </div>
          </div>
        </div>

        {feedback ? (
          <div
            className="rounded-4.5 type-body-sm"
            style={{
              padding: "14px 16px",
              border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
              background: withBrandOpacity("primary", 0.1),
              color: withThemeOpacity("text", 0.86),
            }}
          >
            <LocalizedText text={feedback} />
          </div>
        ) : null}

        <div className="flex flex-wrap gap-3 items-center">
          <button
            className="min-h-12 inline-flex items-center justify-center gap-2.5 type-button weight-bold"
            type="button"
            onClick={() => void handleRecover()}
            disabled={isRecovering}
            style={{
              padding: "0 20px",
              borderRadius: borderRadius.lg,
              border: "none",
              background: brandGradients.diagonal,
              color: "#ffffff",
              cursor: isRecovering ? "wait" : "pointer",
              opacity: isRecovering ? 0.84 : 1,
            }}
          >
            <RefreshCcw size={18} />
            <LocalizedText
              text={isRecovering ? "Recovering..." : "Recover account"}
            />
          </button>

          <button
            className="min-h-12 inline-flex items-center justify-center gap-2.5 type-button"
            type="button"
            onClick={() => void handleSignOut()}
            disabled={isRecovering}
            style={{
              padding: "0 20px",
              borderRadius: borderRadius.lg,
              border: `1px solid ${withThemeOpacity("text", isLightTheme ? 0.1 : 0.18)}`,
              background: "transparent",
              color: withThemeOpacity("text", 0.82),
              cursor: isRecovering ? "not-allowed" : "pointer",
              opacity: isRecovering ? 0.7 : 1,
            }}
          >
            <LogOut size={18} />
            <LocalizedText text="Sign out for now" />
          </button>
        </div>
      </section>
    </main>
  );
}
