"use client";

import { LoaderCircle, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { authClient } from "@/lib/auth-client";
import { brandColors, withBrandOpacity, withThemeOpacity } from "@/styles/colors";
import { typography } from "@/styles/typography";

export function DashboardSignOutButton({
  compact = false,
}: {
  compact?: boolean;
} = {}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSignOut = () => {
    startTransition(async () => {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push("/home");
            router.refresh();
          },
        },
      });
    });
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isPending}
      style={{
        minHeight: compact ? 40 : 44,
        padding: compact ? "0 16px" : "0 18px",
        borderRadius: "var(--radius-lg)",
        border: `1px solid var(--dashboard-border, ${withBrandOpacity("primary", 0.35)})`,
        background: `var(--dashboard-panel-soft, ${withThemeOpacity("surface", 0.24)})`,
        color: `var(--dashboard-accent, ${brandColors.primary})`,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: compact ? 8 : 10,
        cursor: isPending ? "wait" : "pointer",
        transition: "background-color 180ms ease, border-color 180ms ease, transform 180ms ease",
        ...typography.button,
      }}
    >
      {isPending ? <LoaderCircle size={16} className="animate-spin" /> : <LogOut size={16} />}
      Sign out
    </button>
  );
}
