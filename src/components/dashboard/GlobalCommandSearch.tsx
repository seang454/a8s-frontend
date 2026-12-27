"use client";

import { useEffect, useMemo, useState } from "react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { useRouter } from "next/navigation";
import { Search, FolderKanban, Settings, User, Command } from "lucide-react";
import { useProjects } from "@/hooks/use-projects";
import { borderRadius } from "@/styles/border";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function GlobalCommandSearch() {
  const { t } = useDashboardI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const { projects } = useProjects();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const filteredProjects = useMemo(() => {
    if (!query) return [];
    const q = query.toLowerCase();
    return projects.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 5);
  }, [projects, query]);

  const handleSelect = (href: string) => {
    router.push(href);
    setOpen(false);
    setQuery("");
  };

  if (!open) return null;

  return (
    <ViewportPortal>
    <div
      className="fixed inset-0 z-[1000] flex items-start justify-center pt-[15vh] px-4 bg-slate-900/25 dark:bg-black/55"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-[600px] overflow-hidden a8s-glass-panel rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center px-5 py-3.5 gap-3 border-b border-[var(--app-border)]">
          <Search className="w-5 h-5 text-muted" />
          <input
            autoFocus
            placeholder={t("Type a command or search projects...")}
            className="flex-1 a8s-bare-input bg-transparent border-none outline-none text-content placeholder:text-muted/70"
            style={{ fontSize: 15 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="a8s-glass-tray flex items-center gap-1.5 px-2 py-0.5 rounded-xl">
            <span className="text-xs font-semibold text-muted">Esc</span>
          </div>
        </div>

        <div className="max-h-[400px] overflow-y-auto p-2.5 a8s-dropdown-scroll">
          {query && filteredProjects.length > 0 && (
            <div className="mb-3">
              <div className="px-3 py-1.5 text-[11px] font-semibold text-muted">
                {t("Projects")}
              </div>
              {filteredProjects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => handleSelect(`/project/${project.id}`)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/60 dark:hover:bg-white/[0.08] text-left transition-colors cursor-pointer"
                >
                  <FolderKanban className="w-4 h-4 text-primary" />
                  <span className="flex-1 text-sm font-semibold text-content">{project.name}</span>
                  <span className="text-xs text-muted">{project.kind}</span>
                </button>
              ))}
            </div>
          )}

          <div className="mb-1">
            <div className="px-3 py-1.5 text-[11px] font-semibold text-muted">
              {t("System")}
            </div>
            <button
              onClick={() => handleSelect("/dashboard")}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/60 dark:hover:bg-white/[0.08] text-left transition-colors cursor-pointer"
            >
              <Command className="w-4 h-4 text-muted" />
              <span className="flex-1 text-sm font-medium text-content">{t("Go to Dashboard")}</span>
            </button>
            <button
              onClick={() => handleSelect("/settings")}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/60 dark:hover:bg-white/[0.08] text-left transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 text-muted" />
              <span className="flex-1 text-sm font-medium text-content">{t("Settings")}</span>
            </button>
            <button
              onClick={() => handleSelect("/profile")}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/60 dark:hover:bg-white/[0.08] text-left transition-colors cursor-pointer"
            >
              <User className="w-4 h-4 text-muted" />
              <span className="flex-1 text-sm font-medium text-content">{t("Profile")}</span>
            </button>
          </div>
        </div>

        {!query && (
          <div
            className="px-5 py-3 border-t border-[var(--app-border)] flex items-center justify-between"
            style={{ background: "var(--glass-tray-bg)" }}
          >
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="a8s-glass-elevated text-xs text-content font-semibold px-1.5 py-0.5 rounded-full">↑↓</span>
                <span className="text-xs text-muted font-medium">{t("Navigate")}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="a8s-glass-elevated text-xs text-content font-semibold px-1.5 py-0.5 rounded-full">↵</span>
                <span className="text-xs text-muted font-medium">{t("Select")}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </ViewportPortal>
  );
}
