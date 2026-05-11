"use client";

import { LockKeyhole, X } from "lucide-react";
import { borderRadius } from "@/styles/border";

type PrivateRepositoryAccessModalProps = {
  open: boolean;
  providerLabel: string;
  busy?: boolean;
  mode?: "connect" | "change";
  onClose: () => void;
  onConfirm: (accessLevel: "public" | "private") => void;
};

export function PrivateRepositoryAccessModal({
  open,
  providerLabel,
  busy = false,
  mode = "connect",
  onClose,
  onConfirm,
}: PrivateRepositoryAccessModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4">
      <div
        className="grid w-[min(100%,440px)] gap-4 border bg-(--dashboard-panel) p-5 shadow-2xl"
        style={{
          borderColor: "var(--dashboard-border)",
          borderRadius: borderRadius.xl,
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl border border-(--dashboard-border) bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
              <LockKeyhole size={18} />
            </span>
            <div className="grid gap-1">
              <h2 className="m-0 text-[17px] font-semibold text-(--dashboard-text)">
                Repository access
              </h2>
              <p className="m-0 text-[14px] leading-6 text-(--dashboard-muted)">
                Choose what {providerLabel} repositories A8S can read. Public-only access keeps private repositories hidden.
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            disabled={busy}
            className="grid h-8 w-8 place-items-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-muted)"
          >
            <X size={15} />
          </button>
        </div>

        <div className="grid gap-2 rounded-2xl border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_72%,transparent)] p-3 text-[13px] leading-5 text-(--dashboard-muted-strong)">
          <span>Public only: show public repositories and keep private access disallowed.</span>
          <span>Allow private: redirect to {providerLabel} to approve the stronger repository scope.</span>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onConfirm("public")}
            disabled={busy}
            className="min-h-11 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-[14px] font-bold text-(--dashboard-text)"
          >
            {mode === "change" ? "Use public only" : "Connect public only"}
          </button>
          <button
            type="button"
            onClick={() => onConfirm("private")}
            disabled={busy}
            className="min-h-11 rounded-2xl bg-[linear-gradient(135deg,var(--primary),var(--secondary))] px-4 text-[14px] font-bold text-white shadow-[0_6px_14px_rgb(255_106_24/0.14)]"
          >
            Allow private repositories
          </button>
        </div>
      </div>
    </div>
  );
}
