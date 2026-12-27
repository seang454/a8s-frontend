"use client";

import { LoaderCircle, LogOut } from "lucide-react";
import { useTransition } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { signOutCompletely } from "@/lib/auth-client";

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
    <button
      className={`a8s-btn-glass px-4 text-[13px] ${compact ? "h-9" : "h-10"}`}
      type="button"
      onClick={handleSignOut}
      disabled={isPending}
    >
      {isPending ? <LoaderCircle size={15} className="animate-spin" /> : <LogOut size={15} />}
      <LocalizedText text={messages.navbar.signOut} />
    </button>
  );
}
