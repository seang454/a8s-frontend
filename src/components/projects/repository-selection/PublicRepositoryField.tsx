"use client";

import { useId, useState, type FormEvent } from "react";
import { Globe, LoaderCircle } from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import type { RepositoryListItem } from "@/store/slices/repo-import-slice";

/** Takes a public repository by its address, for people who did not connect an account. */
export function PublicRepositoryField({ onFound }: { onFound: (repository: RepositoryListItem) => void }) {
  const { t } = useDashboardI18n();
  const id = useId();
  const [address, setAddress] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (checking || !address.trim()) {
      return;
    }
    setChecking(true);
    setError(null);
    try {
      const response = await fetch(`/api/public-repository?url=${encodeURIComponent(address.trim())}`, { cache: "no-store" });
      const payload = await response.json();
      if (response.ok) {
        onFound(payload as RepositoryListItem);
        setAddress("");
      } else {
        setError(payload?.message || "Could not reach the repository right now. Please try again.");
      }
    } catch {
      setError("Could not reach the repository right now. Please try again.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-content">
        {t("Public URL")}{" "}
        <span className="font-normal text-muted">{t("No account needed. Works for public repositories on GitHub and GitLab.")}</span>
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <span className="relative min-w-0 flex-[1_1_260px]">
          <Globe size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            id={id}
            value={address}
            onChange={(event) => {
              setAddress(event.target.value);
              setError(null);
            }}
            placeholder="https://github.com/laravel/laravel"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className="h-10 w-full rounded-2xl border border-(--form-input-border) bg-(--form-input-bg) pl-9 pr-3 text-[13px] text-content outline-none focus-visible:border-(--dashboard-accent)"
          />
        </span>
        <button
          type="submit"
          disabled={checking || !address.trim()}
          className="a8s-btn-glass h-10 gap-1.5 px-4 text-[13px] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {checking ? <LoaderCircle size={14} aria-hidden="true" className="animate-spin" /> : null}
          {checking ? t("Checking...") : t("Use repository")}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="m-0 text-[13px] text-(--danger-fg)">
          {t(error)}
        </p>
      ) : null}
    </form>
  );
}
