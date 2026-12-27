"use client";

import type { RefObject } from "react";
import { Check, ChevronDown, Search, Workflow } from "lucide-react";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import { getRepositoryProviderLabel } from "@/data/deployments/deployment-data";
import type { CanvasImportMode } from "@/types/project-canvas";
import type { ProviderKey } from "@/store/slices/repo-import-slice";
import { providers } from "./selection-helpers";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type Props = {
  importMode: CanvasImportMode;
  provider: ProviderKey;
  providerMenuOpen: boolean;
  hoveredProviderOption: ProviderKey | null;
  providerMenuRef: RefObject<HTMLLabelElement | null>;
  searchValue: string;
  selectedCount: number;
  statusMessage: string;
  onHoverProviderOption: (provider: ProviderKey | null) => void;
  onProviderChange: (provider: ProviderKey) => void;
  onSearchChange: (value: string) => void;
  onToggleProviderMenu: () => void;
};

export function MicroserviceRepositoryToolbar({
  importMode,
  provider,
  providerMenuOpen,
  hoveredProviderOption,
  providerMenuRef,
  searchValue,
  selectedCount,
  statusMessage,
  onHoverProviderOption,
  onProviderChange,
  onSearchChange,
  onToggleProviderMenu,
}: Props) {
  const { t } = useDashboardI18n();
  return (
    <div className="grid w-full gap-3">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        <label className="relative z-50 grid" ref={providerMenuRef}>
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={providerMenuOpen}
            onClick={onToggleProviderMenu}
            className="a8s-glass-subcard flex h-10 items-center justify-between rounded-full pl-11 pr-9 text-left transition-all cursor-pointer hover:border-primary/40"
          >
            <span className="inline-flex items-center text-sm font-semibold leading-none text-content">
              {t(getRepositoryProviderLabel(provider))}
            </span>
          </button>

          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2">
            <RepoProviderMark provider={provider} compact />
          </span>

          <span className="pointer-events-none absolute right-2.5 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--app-surface-strong)] text-muted">
            <ChevronDown
              size={12}
              strokeWidth={2.25}
              className={`transition-transform ${providerMenuOpen ? "rotate-180" : ""}`}
            />
          </span>

          {providerMenuOpen ? (
            <div
              role="listbox"
              aria-label={t("Repository provider")}
              className="a8s-glass-card absolute top-[calc(100%+8px)] z-50 grid w-full gap-1.5 rounded-2xl p-2 shadow-[var(--glass-panel-shadow)]"
              style={{
                backgroundColor: "color-mix(in srgb, var(--app-surface) 96%, transparent)",
              }}
            >
              {providers.map((option) => {
                const active = option === provider;
                const hovered = hoveredProviderOption === option;

                return (
                  <button
                    key={option}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => onHoverProviderOption(option)}
                    onMouseLeave={() => onHoverProviderOption(null)}
                    onClick={() => onProviderChange(option)}
                    className={`grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? "border-primary/30 bg-primary/10"
                        : hovered
                          ? "border-[var(--app-border)] bg-[var(--app-surface-strong)]"
                          : "border-transparent bg-transparent"
                    }`}
                  >
                    <RepoProviderMark provider={option} compact />
                    <div className="grid min-w-0 gap-0.5">
                      <span className="text-sm font-semibold leading-tight text-content">
                        {t(getRepositoryProviderLabel(option))}
                      </span>
                      <span className="text-xs text-muted">
                        {option === "github"
                          ? t("Browse GitHub repositories")
                          : t("Browse GitLab repositories")}
                      </span>
                    </div>
                    {active ? (
                      <span className="inline-flex h-5.5 w-5.5 items-center justify-center rounded-full bg-primary text-white">
                        <Check size={12} strokeWidth={2.6} />
                      </span>
                    ) : (
                      <span />
                    )}
                  </button>
                );
              })}
            </div>
          ) : null}
        </label>

        <label className="relative grid">
          <input
            type="search"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t("Search repositories...")}
            style={{ paddingLeft: "2.35rem" }}
            className="a8s-form-input h-10 w-full rounded-full pr-3 text-sm"
          />

          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
            <Search size={14} />
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="grid gap-0.5">
          <strong className="text-sm font-semibold text-content">
            {t(getRepositoryProviderLabel(provider))}{" "}{t("repositories")}
          </strong>
          <span className="text-xs text-muted">{t(statusMessage)}</span>
        </div>

        <span className="inline-flex h-7 items-center justify-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 text-[11px] font-semibold text-primary">
          <Workflow size={11} />
          {importMode === "mono-repo"
            ? selectedCount === 1
              ? t("1 repository selected")
              : t("Select 1 repository")
            : t("{0} repositories selected", [selectedCount])}
        </span>
      </div>
    </div>
  );
}
