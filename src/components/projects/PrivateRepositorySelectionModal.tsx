"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";

import {
  Check,
  GitBranch,
  LockKeyhole,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, useDeferredValue } from "react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  selectRepoImportProviderStates,
  selectRepoImportWhitelistedPrivateRepoIds,
} from "@/store/selectors/repo-import-selectors";
import {
  whitelistPrivateRepositories,
  type ProviderKey,
} from "@/store/slices/repo-import-slice";
import { borderRadius } from "@/styles/border";
import { getRepositoryProviderLabel } from "@/data/deployments/deployment-data";

type PrivateRepositorySelectionModalProps = {
  open: boolean;
  provider: ProviderKey;
  onClose: () => void;
  onConnectPrivate: () => void;
};

export function PrivateRepositorySelectionModal({
  open,
  provider,
  onClose,
  onConnectPrivate,
}: PrivateRepositorySelectionModalProps) {
  const dispatch = useAppDispatch();
  const providerStates = useAppSelector(selectRepoImportProviderStates);
  const whitelistedIds = useAppSelector(selectRepoImportWhitelistedPrivateRepoIds);
  const [searchValue, setSearchValue] = useState("");
  const deferredSearchValue = useDeferredValue(searchValue);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showConfirmation, setShowConfirmation] = useState(false);

  const activeState = providerStates[provider];
  const isPrivateAuthorized = activeState.accessLevel === "private";
  const providerLabel = getRepositoryProviderLabel(provider);

  // Filter for private repositories that aren't already whitelisted
  const privateRepositories = useMemo(() => {
    if (!activeState.repositories) return [];
    const whitelistedForProvider = new Set(whitelistedIds[provider] || []);
    
    return activeState.repositories.filter(
      (repo) => repo.privateRepo && !whitelistedForProvider.has(repo.id || "")
    );
  }, [activeState.repositories, whitelistedIds, provider]);

  const filteredRepositories = useMemo(() => {
    const query = deferredSearchValue.trim().toLowerCase();
    if (!query) return privateRepositories;
    
    return privateRepositories.filter(
      (repo) => 
        repo.name.toLowerCase().includes(query) || 
        (repo.fullName && repo.fullName.toLowerCase().includes(query))
    );
  }, [privateRepositories, deferredSearchValue]);

  useEffect(() => {
    if (!open) {
      import("react").then(({ startTransition }) => {
        startTransition(() => {
          setSearchValue("");
          setSelectedIds(new Set());
          setShowConfirmation(false);
        });
      });
    }
  }, [open]);

  const toggleSelection = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleImport = () => {
    if (selectedIds.size === 0) return;
    setShowConfirmation(true);
  };

  const handleConfirm = () => {
    dispatch(
      whitelistPrivateRepositories({
        provider,
        repoIds: Array.from(selectedIds),
      })
    );
    onClose();
  };

  if (!open) return null;

  return (
    <ViewportPortal>
    <div className="fixed inset-0 z-[1000] grid place-items-center bg-slate-900/20 dark:bg-black/55 p-4 backdrop-blur-[6px]">
      <div
        className="relative grid w-[min(100%,540px)] overflow-hidden rounded-[26px] a8s-glass-panel"
        style={{
          gridTemplateRows: "auto 1fr auto",
          maxHeight: "min(90vh, 700px)",
        }}
      >
        <FormGridBackdrop />
        {/* Header */}
        <div
          className="relative z-10 flex items-center justify-between gap-4 px-6 py-4.5 border-b"
          style={{ borderColor: "var(--dashboard-border-soft)" }}
        >
          <div className="flex items-center gap-3.5">
            <span
              className="grid h-10 w-10 min-w-10 place-items-center rounded-2xl shrink-0"
              style={{
                background: "rgb(var(--primary-rgb) / 0.12)",
                color: "var(--primary)",
                border: "1px solid rgb(var(--primary-rgb) / 0.28)",
              }}
            >
              <LockKeyhole size={18} />
            </span>
            <div className="grid gap-0.5">
              <h3 className="m-0 text-[17px] font-bold text-(--dashboard-text)">
                Import Private Repositories
              </h3>
              <p className="m-0 text-xs leading-relaxed text-(--dashboard-muted)">
                Select the private {providerLabel} repositories you want to see in your workspace.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="a8s-form-close-btn shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content Area */}
        <div className="relative z-10 grid overflow-hidden">
          {!isPrivateAuthorized ? (
            <div className="grid place-items-center gap-5 p-10 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
                <ShieldAlert size={28} />
              </div>
              <div className="grid gap-2">
                <strong className="text-base font-bold text-(--dashboard-text)">
                  Private Access Required
                </strong>
                <p className="max-w-[320px] text-base leading-relaxed text-(--dashboard-muted)">
                  To list your private repositories, you need to authorize A8S. We recommend selecting <strong>&quot;Only select repositories&quot;</strong> on GitHub to keep your other projects private.
                </p>
              </div>
              <button
                type="button"
                onClick={onConnectPrivate}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-(--dashboard-text) px-6 text-base font-bold text-(--dashboard-panel) transition-transform active:scale-95"
              >
                Grant Specific Repo Access
              </button>
            </div>
          ) : showConfirmation ? (
            <div className="grid place-items-center gap-5 p-10 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-green-500/10 text-green-500">
                <ShieldCheck size={28} />
              </div>
              <div className="grid gap-2">
                <strong className="text-base font-bold text-(--dashboard-text)">
                  Confirm Management Permissions
                </strong>
                <p className="max-w-[340px] text-base leading-relaxed text-(--dashboard-muted)">
                  A8S will now have access to read and manage the {selectedIds.size} selected private {selectedIds.size === 1 ? 'repository' : 'repositories'}. Proceed with import?
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowConfirmation(false)}
                  className="h-10 rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) px-5 text-base font-medium text-(--dashboard-text)"
                >
                  Go Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="h-10 rounded-full bg-(--dashboard-text) px-6 text-base font-bold text-(--dashboard-panel)"
                >
                  Yes, Import Repos
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 p-5">
              <div className="relative">
                <input
                  type="search"
                  placeholder={`Search your private ${providerLabel} repos...`}
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  className="a8s-form-input pl-10 pr-4"
                />
                <Search size={16} className="absolute left-3.5 top-3 text-(--dashboard-muted)" />
              </div>

              <div className="grid gap-2 overflow-y-auto pr-1" style={{ maxHeight: 320 }}>
                {filteredRepositories.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-base text-(--dashboard-muted)">
                      {deferredSearchValue.trim()
                        ? `No private repos matching &quot;${deferredSearchValue}&quot;`
                        : "No private repositories found to import."}
                    </p>
                  </div>
                ) : (
                  filteredRepositories.map((repo) => {
                    const isSelected = selectedIds.has(repo.id || "");
                    return (
                      <button
                        key={repo.id}
                        type="button"
                        onClick={() => toggleSelection(repo.id || "")}
                        className={`flex items-center justify-between gap-4 rounded-lg border p-3 text-left transition-all ${
                          isSelected
                            ? "border-(--dashboard-accent) bg-(--dashboard-accent-soft)"
                            : "border-(--dashboard-border) bg-(--dashboard-panel) hover:bg-(--dashboard-panel-soft)"
                        }`}
                      >
                        <div className="grid gap-1 min-w-0">
                          <strong className="truncate text-base font-semibold text-(--dashboard-text)">
                            {repo.fullName || repo.name}
                          </strong>
                          <div className="flex items-center gap-2 text-base text-(--dashboard-muted)">
                            <GitBranch size={12} />
                            <span>{repo.defaultBranch || 'main'}</span>
                          </div>
                        </div>
                        <div
                          className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                            isSelected
                              ? "border-(--dashboard-accent) bg-(--dashboard-accent) text-white"
                              : "border-(--dashboard-border) bg-(--dashboard-panel)"
                          }`}
                        >
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="relative z-10 flex items-center justify-between px-6 py-4 border-t"
          style={{ borderColor: "var(--dashboard-border-soft)" }}
        >
          <p className="text-xs text-(--dashboard-muted)">
            {selectedIds.size > 0 
              ? `${selectedIds.size} repos selected` 
              : "Private repos stay hidden until you import them."}
          </p>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="a8s-form-cancel-btn"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0 || !isPrivateAuthorized || showConfirmation}
              onClick={handleImport}
              className="a8s-form-submit-btn"
            >
              Import Selected
            </button>
          </div>
        </div>
      </div>
    </div>
    </ViewportPortal>
  );
}
