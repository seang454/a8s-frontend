"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, FolderKanban, Settings, User, BookOpen, X, Command } from "lucide-react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

export function GlobalCommandSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const projects = useAppSelector((state) => state.liveProjects.projects);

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
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4"
      style={{ background: "rgba(0, 0, 0, 0.4)", backdropFilter: "blur(4px)" }}
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-[600px] overflow-hidden shadow-2xl border border-(--dashboard-border)"
        style={{
          background: "var(--dashboard-panel)",
          borderRadius: borderRadius.xl,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center px-4 py-3 gap-3 border-b border-(--dashboard-border)">
          <Search className="w-5 h-5 text-muted-foreground/50" />
          <input
            autoFocus
            placeholder="Type a command or search projects..."
            className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground/40"
            style={{ fontSize: 16 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="flex items-center gap-1.5 px-1.5 py-0.5 rounded border border-(--dashboard-border) bg-muted/30">
            <span className="text-[10px] font-medium text-muted-foreground/60 uppercase">Esc</span>
          </div>
        </div>

        <div className="max-h-[400px] overflow-y-auto p-2 scrollbar-hide">
          {query && filteredProjects.length > 0 && (
            <div className="mb-4">
              <div className="px-3 py-1.5 text-[11px] font-semibold text-muted-foreground/50 uppercase tracking-wider">
                Projects
              </div>
              {filteredProjects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => handleSelect(`/project/${project.id}`)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/50 text-left transition-colors"
                >
                  <FolderKanban className="w-4 h-4 text-primary/60" />
                  <span className="flex-1 text-sm font-medium">{project.name}</span>
                  <span className="text-[11px] text-muted-foreground/40">{project.kind}</span>
                </button>
              ))}
            </div>
          )}

          <div className="mb-2">
            <div className="px-3 py-1.5 text-[11px] font-semibold text-muted-foreground/50 uppercase tracking-wider">
              System
            </div>
            <button
              onClick={() => handleSelect("/dashboard")}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/50 text-left transition-colors"
            >
              <Command className="w-4 h-4 text-muted-foreground/60" />
              <span className="flex-1 text-sm font-medium">Go to Dashboard</span>
            </button>
            <button
              onClick={() => handleSelect("/settings")}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/50 text-left transition-colors"
            >
              <Settings className="w-4 h-4 text-muted-foreground/60" />
              <span className="flex-1 text-sm font-medium">Settings</span>
            </button>
            <button
              onClick={() => handleSelect("/profile")}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/50 text-left transition-colors"
            >
              <User className="w-4 h-4 text-muted-foreground/60" />
              <span className="flex-1 text-sm font-medium">Profile</span>
            </button>
            <button
              onClick={() => handleSelect("/guide")}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/50 text-left transition-colors"
            >
              <BookOpen className="w-4 h-4 text-muted-foreground/60" />
              <span className="flex-1 text-sm font-medium">Documentation</span>
            </button>
          </div>
        </div>

        {!query && (
          <div className="px-4 py-3 border-t border-(--dashboard-border) flex items-center justify-between bg-muted/10">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-muted-foreground/50 font-medium border border-(--dashboard-border) px-1 rounded bg-muted/20">↑↓</span>
                <span className="text-[10px] text-muted-foreground/40 font-medium">Navigate</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-muted-foreground/50 font-medium border border-(--dashboard-border) px-1 rounded bg-muted/20">↵</span>
                <span className="text-[10px] text-muted-foreground/40 font-medium">Select</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
