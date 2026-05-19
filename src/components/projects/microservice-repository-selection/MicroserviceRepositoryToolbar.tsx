"use client";

import type { RefObject } from "react";
import { Check, ChevronDown, Search, Workflow } from "lucide-react";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import { getRepositoryProviderLabel } from "@/data/deployments/deployment-data";
import type { CanvasImportMode } from "@/types/project-canvas";
import type { ProviderKey } from "@/store/slices/repo-import-slice";
import { providers } from "./selection-helpers";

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
  return (
    <div className="grid gap-3 w-full">
      <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))]">
        <label className="relative grid z-50" ref={providerMenuRef}>
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={providerMenuOpen}
            onClick={onToggleProviderMenu}
            className="flex min-h-10.5 items-center justify-between rounded-[18px] border px-14 pr-11 text-left shadow-[inset_0_1px_0_color-mix(in_srgb,white_7%,transparent),0_14px_26px_color-mix(in_srgb,black_6%,transparent)]"
            style={{
              borderColor: providerMenuOpen
                ? "color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)"
                : "color-mix(in srgb, var(--dashboard-border) 76%, #7a5434 24%)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 90%, #312115 10%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 94%, black 6%) 100%)",
              boxShadow: providerMenuOpen
                ? "inset 0 1px 0 color-mix(in srgb, white 7%, transparent), 0 0 0 4px color-mix(in srgb, var(--dashboard-accent-soft) 72%, transparent), 0 14px 26px color-mix(in srgb, black 6%, transparent)"
                : undefined,
            }}
          >
            <span className="inline-flex items-center text-[18px] font-semibold leading-none text-(--dashboard-text)">
              {getRepositoryProviderLabel(provider)}
            </span>
          </button>

          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
            <RepoProviderMark provider={provider} compact />
          </span>

          <span className="pointer-events-none absolute bottom-2.25 top-2.25 left-11.75 w-px bg-[linear-gradient(180deg,transparent,color-mix(in_srgb,var(--dashboard-border)_76%,white_24%),transparent)]" />

          <span className="pointer-events-none absolute right-2.25 top-1/2 inline-flex h-5.5 w-5.5 -translate-y-1/2 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--dashboard-border)_72%,white_28%)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_94%,white_6%),color-mix(in_srgb,var(--dashboard-panel)_86%,black_14%))] text-(--dashboard-muted-strong) shadow-[inset_0_1px_0_color-mix(in_srgb,white_10%,transparent)]">
            <ChevronDown size={13} strokeWidth={2.25} />
          </span>

          {providerMenuOpen ? (
            <div
              role="listbox"
              aria-label="Repository provider"
              className="w-full absolute top-[calc(100%+10px)] z-50 grid gap-2 rounded-3xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_98%,white_2%)_0%,color-mix(in_srgb,var(--dashboard-panel-soft)_96%,white_4%)_100%)] p-3 shadow-[0_18px_38px_var(--dashboard-shadow)]"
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
                    className="grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-[18px] border px-3 py-3 text-left"
                    style={{
                      borderColor: active
                        ? "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)"
                        : hovered
                          ? "color-mix(in srgb, var(--dashboard-border) 82%, white 18%)"
                          : "transparent",
                      background: active
                        ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 68%, var(--dashboard-panel) 32%) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)"
                        : hovered
                          ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 92%, white 8%) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)"
                          : "transparent",
                    }}
                  >
                    <RepoProviderMark provider={option} compact />
                    <div className="grid min-w-0 gap-0.75">
                      <span className="text-[14px] font-semibold leading-[1.1] text-(--dashboard-text)">
                        {getRepositoryProviderLabel(option)}
                      </span>
                      <span className="text-[12px] text-(--dashboard-muted)">
                        {option === "github"
                          ? "Browse GitHub repositories"
                          : "Browse GitLab repositories"}
                      </span>
                    </div>
                    {active ? (
                      <span className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_26%,transparent)] bg-(--dashboard-panel) text-(--dashboard-accent)">
                        <Check size={13} strokeWidth={2.4} />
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
            placeholder="Search repositories"
            className="min-h-10 w-full rounded-[18px] border border-(--dashboard-border) bg-(--dashboard-panel) pl-9 pr-3 text-[14px] text-(--dashboard-text) outline-none"
          />

          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-(--dashboard-muted)">
            <Search size={16} />
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-1">
          <strong className="text-[16px] font-semibold text-(--dashboard-text)">
            {getRepositoryProviderLabel(provider)} repositories
          </strong>
          <span className="text-[14px] text-(--dashboard-muted)">
            {statusMessage}
          </span>
        </div>

        <span className="inline-flex min-h-8.5 items-center justify-center gap-2 rounded-[18px] border border-[color-mix(in_srgb,var(--dashboard-accent)_28%,var(--dashboard-border)_72%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-accent)">
          <Workflow size={12} />
          {importMode === "mono-repo"
            ? selectedCount === 1
              ? "1 repository selected"
              : "Select 1 repository"
            : `${selectedCount} repositories selected`}
        </span>
      </div>
    </div>
  );
}
