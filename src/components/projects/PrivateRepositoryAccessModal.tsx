"use client";

import { LockKeyhole, X } from "lucide-react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";
import { useState } from "react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t } = useDashboardI18n();
  const [selected, setSelected] = useState<AccessLevel>("public");

  if (!open) return null;

  return (
    <ViewportPortal>
    <div className="fixed inset-0 z-[1000] grid place-items-center bg-slate-900/20 dark:bg-black/55 p-4">
      <div
        className="relative w-[min(100%,440px)] overflow-hidden rounded-2xl a8s-glass-panel flex flex-col"
      >
        <FormGridBackdrop />
        {/* Header */}
        <div
          className="relative z-10 flex items-center justify-between gap-3 px-6 py-4.5 border-b"
          style={{ borderColor: "var(--dashboard-border-soft)" }}
        >
          <div className="flex items-center gap-3">
            <span
              className="grid h-10 w-10 min-w-10 place-items-center rounded-xl shrink-0"
              style={{
                background: "rgb(var(--primary-rgb) / 0.12)",
                color: "var(--primary)",
                border: "1px solid rgb(var(--primary-rgb) / 0.28)",
              }}
            >
              <LockKeyhole size={18} />
            </span>
            <div>
              <p className="m-0 text-sm font-semibold text-(--dashboard-text)">
                {t("Repository access")}
              </p>
              <p className="m-0 text-xs leading-5 text-(--dashboard-muted)">
                {t("Choose what")}{" "}{t(providerLabel)}{" "}{t("repositories A8S can read.")}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={t("Close")}
            onClick={onClose}
            disabled={busy}
            className="a8s-form-close-btn shrink-0 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        {/* Options */}
        <div className="relative z-10 grid gap-2.5 p-6">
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
              className="a8s-form-section flex cursor-pointer items-start gap-3 transition-colors has-[:checked]:border-[var(--form-input-focus-border)]"
            >
              <input
                type="radio"
                name="repo-access"
                value={value}
                checked={selected === value}
                onChange={() => setSelected(value)}
                disabled={busy}
                className="mt-1 accent-[var(--primary)]"
              />
              <div>
                <p className="m-0 text-sm font-semibold text-(--dashboard-text)">
                  {t(label)}
                </p>
                <p className="m-0 text-xs leading-5 text-(--dashboard-muted) mt-0.5">
                  {t(description)}
                </p>
              </div>
            </label>
          ))}
        </div>

        {/* Footer */}
        <div
          className="relative z-10 flex items-center justify-end gap-3 px-6 py-4 border-t"
          style={{ borderColor: "var(--dashboard-border-soft)" }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="a8s-form-cancel-btn disabled:opacity-50"
          >
            {t("Cancel")}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(selected)}
            disabled={busy}
            className="a8s-form-submit-btn disabled:opacity-50"
          >
            {mode === "change" ? t("Save changes") : t("Connect")}
          </button>
        </div>
      </div>
    </div>
    </ViewportPortal>
  );
}