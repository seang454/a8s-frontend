"use client";

import { LockKeyhole, X } from "lucide-react";
import { useState } from "react";
import { borderRadius } from "@/styles/border";

type AccessLevel = "public" | "private";

type PrivateRepositoryAccessModalProps = {
  open: boolean;
  providerLabel: string;
  busy?: boolean;
  mode?: "connect" | "change";
  onClose: () => void;
  onConfirm: (accessLevel: AccessLevel) => void;
};

export function PrivateRepositoryAccessModal({
  open,
  providerLabel,
  busy = false,
  mode = "connect",
  onClose,
  onConfirm,
}: PrivateRepositoryAccessModalProps) {
  const [selected, setSelected] = useState<AccessLevel>("public");

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
      <div
        className="w-[min(100%,400px)] overflow-hidden border bg-(--dashboard-panel) shadow-xl"
        style={{
          borderColor: "var(--dashboard-border)",
          borderRadius: borderRadius.lg,
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-5 pb-4">
          <div className="flex items-start gap-3">
            <span
              className="grid h-8 w-8 min-w-8 place-items-center border border-(--dashboard-border) bg-(--dashboard-panel-soft) text-(--dashboard-muted)"
              style={{ borderRadius: 8 }}
            >
              <LockKeyhole size={15} />
            </span>
            <div>
              <p className="m-0 text-[15px] font-semibold text-(--dashboard-text)">
                Repository access
              </p>
              <p className="m-0 text-[13px] leading-5 text-(--dashboard-muted)">
                Choose what {providerLabel} repositories A8S can read.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            disabled={busy}
            className="grid h-7 w-7 min-w-7 place-items-center rounded-md border border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-muted) disabled:opacity-50"
          >
            <X size={13} />
          </button>
        </div>

        {/* Options */}
        <div className="grid gap-2 px-5 pb-5">
          {(
            [
              {
                value: "public" as AccessLevel,
                label: "Public only",
                description: "Access public repositories. Private ones stay hidden.",
              },
              {
                value: "private" as AccessLevel,
                label: "Include private",
                description: `Redirects to ${providerLabel} to approve the extended scope.`,
              },
            ] as const
          ).map(({ value, label, description }) => (
            <label
              key={value}
              className="flex cursor-pointer items-start gap-3 rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) p-3 transition-colors has-[:checked]:border-(--dashboard-accent) has-[:checked]:bg-(--dashboard-accent-soft)"
            >
              <input
                type="radio"
                name="repo-access"
                value={value}
                checked={selected === value}
                onChange={() => setSelected(value)}
                disabled={busy}
                className="mt-0.5 accent-(--dashboard-accent)"
              />
              <div>
                <p className="m-0 text-[13px] font-semibold text-(--dashboard-text)">
                  {label}
                </p>
                <p className="m-0 text-[12px] leading-5 text-(--dashboard-muted)">
                  {description}
                </p>
              </div>
            </label>
          ))}

          {/* Footer */}
          <div className="mt-1 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="h-9 flex-1 rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) text-[13px] font-medium text-(--dashboard-muted) disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onConfirm(selected)}
              disabled={busy}
              className="h-9 flex-[2] rounded-lg bg-(--dashboard-text) text-[13px] font-semibold text-(--dashboard-panel) disabled:opacity-50"
            >
              {mode === "change" ? "Save changes" : "Connect"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}