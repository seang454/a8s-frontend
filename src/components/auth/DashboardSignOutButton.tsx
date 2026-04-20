"use client";

import { LoaderCircle, LogOut } from "lucide-react";
import { useTransition } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { signOutCompletely } from "@/lib/auth-client";
import { borderRadius } from "@/styles/border";
import { brandColors, withBrandOpacity, withThemeOpacity } from "@/styles/colors";

export function DashboardSignOutButton({
  compact = false,
}: {
  compact?: boolean;
} = {}) {
  const { messages } = useSiteI18n();
  const [isPending, startTransition] = useTransition();

  const handleSignOut = () => {
    startTransition(async () => {
      await signOutCompletely("/home");
    });
  };

  return (
    <button className="inline-flex items-center justify-center type-button"
      type="button"
      onClick={handleSignOut}
      disabled={isPending}
      style={{
        minHeight: compact ? 40 : 44,
        padding: compact ? "0 16px" : "0 18px",
        borderRadius: borderRadius.lg,
        border: `1px solid var(--dashboard-border, ${withBrandOpacity("primary", 0.35)})`,
        background: `var(--dashboard-panel-soft, ${withThemeOpacity("surface", 0.24)})`,
        color: `var(--dashboard-accent, ${brandColors.primary})`,
        gap: compact ? 8 : 10,
        cursor: isPending ? "wait" : "pointer",
        transition: "background-color 180ms ease, border-color 180ms ease, transform 180ms ease",
      }}
    >
      {isPending ? <LoaderCircle size={16} className="animate-spin" /> : <LogOut size={16} />}
      <LocalizedText text={messages.navbar.signOut} />
    </button>
  );
}
