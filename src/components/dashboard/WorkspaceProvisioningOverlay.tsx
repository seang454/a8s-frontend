"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";

import { useEffect, useRef, useState } from "react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { setWorkspaceState, ProvisioningStatus } from "@/store/slices/workspace-slice";
import { LocalizedText } from "@/components/LocalizedText";
import { borderRadius } from "@/styles/border";
import { Loader2, Terminal, AlertCircle } from "lucide-react";
import { preloadProjects } from "@/hooks/use-projects";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function WorkspaceProvisioningOverlay() {
  const { t } = useDashboardI18n();
  const { workspaceId, provisioningStatus, error } = useAppSelector((state) => state.workspace);
  const dispatch = useAppDispatch();
  const [logs, setLogs] = useState<{ message: string; level: string; timestamp: number }[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Pre-fetch projects in the background while provisioning
  useEffect(() => {
    if (provisioningStatus === "PROVISIONING") {
      preloadProjects();
    }
  }, [provisioningStatus]);

  useEffect(() => {
    if (provisioningStatus !== "PROVISIONING" || !workspaceId) return;

    const eventSource = new EventSource(`/api/workspaces/${workspaceId}/onboarding-stream`);

    eventSource.addEventListener("onboarding-log", (event) => {
      try {
        const data = JSON.parse(event.data);
        setLogs((prev) => [...prev, data].slice(-100)); // Keep last 100 logs
      } catch (err) {
        console.error("Failed to parse onboarding log", err);
      }
    });

    eventSource.addEventListener("error", (e) => {
      console.error("SSE Error", e);
      // We don't close immediately to allow reconnection, 
      // but if the workspace is ready we should stop.
    });

    // Also poll for status in case SSE fails
    const statusInterval = setInterval(async () => {
      try {
        const res = await fetch(`/api/workspaces/${workspaceId}/provisioning-status`);
        if (res.ok) {
          const status = await res.json() as ProvisioningStatus;
          if (status !== "PROVISIONING") {
            dispatch(setWorkspaceState({ workspaceId, provisioningStatus: status }));
            if (status === "READY") {
              eventSource.close();
              clearInterval(statusInterval);
            }
          }
        }
      } catch (err) {
        console.error("Failed to poll provisioning status", err);
      }
    }, 2000);

    return () => {
      eventSource.close();
      clearInterval(statusInterval);
    };
  }, [workspaceId, provisioningStatus, dispatch]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  // We keep the logic running in the background (polling/SSE), 
  // but we return null to never block the user from the dashboard.
  return null;

  if (provisioningStatus !== "PROVISIONING" && provisioningStatus !== "FAILED") {
    return null;
  }

  const progressText = provisioningStatus === "FAILED" 
    ? "Provisioning Failed" 
    : logs.length > 0 ? "Progress: 85%" : "Progress: 45%";

  return (
    <ViewportPortal>
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/25 dark:bg-black/55 transition-all duration-500 p-4">
      <div
        className="w-full max-w-2xl overflow-hidden a8s-glass-panel rounded-2xl"
      >
        {/* Header */}
        <div className="p-6 border-b border-[var(--app-border)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="a8s-glass-elevated p-2.5 rounded-xl text-primary">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-content font-semibold text-lg m-0 leading-tight">
                <LocalizedText text={t("Setting up your Workspace")} />
              </h2>
              <p className="text-muted text-sm m-0 mt-1">
                <LocalizedText text={t("We're preparing your Kubernetes environment and observability tools.")} />
              </p>
            </div>
          </div>
          {provisioningStatus === "PROVISIONING" ? (
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-700 dark:text-rose-300" />
          )}
        </div>

        {/* Log Terminal (intentionally dark monospace for ANSI log readability) */}
        <div
          ref={scrollRef}
          className="p-4 h-64 overflow-y-auto font-mono text-sm bg-[#12161d] text-slate-100"
        >
          {logs.length === 0 && (
            <div className="text-slate-400 italic">
              <LocalizedText text={t("Establishing connection to provisioning stream...")} />
            </div>
          )}
          {logs.map((log, i) => (
            <div key={i} className="mb-1.5 flex gap-3 animate-in fade-in slide-in-from-left-2 duration-200">
              <span className="text-soft select-none">
                {new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}
              </span>
              <span className={
                log.level === "error" ? "text-rose-700 dark:text-rose-300" :
                log.level === "warn" ? "text-amber-700 dark:text-amber-300" :
                "text-slate-200"
              }>
                {log.message}
              </span>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          className="p-5 border-t border-[var(--app-border)] flex items-center justify-between"
          style={{ background: "var(--glass-tray-bg)" }}
        >
          <div className="flex items-center gap-4">
            <div className="flex -space-x-2">
               {[0, 1, 2].map(i => (
                 <div key={i} className={`w-2 h-2 rounded-full ${i === 0 ? "bg-primary" : "bg-muted/30"}`} />
               ))}
            </div>
            <span className="text-xs text-muted font-semibold">
              {t(progressText)}
            </span>
          </div>
          
          {provisioningStatus === "FAILED" && (
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20 rounded-full text-sm font-semibold hover:bg-rose-500/20 transition-colors"
            >
              <LocalizedText text={t("Retry Connection")} />
            </button>
          )}

          {provisioningStatus === "PROVISIONING" && (
             <div className="text-sm text-white/30 italic">
               <LocalizedText text={t("This usually takes about 60 seconds.")} />
             </div>
          )}
        </div>

        {error && provisioningStatus === "FAILED" && (
          <div className="p-4 bg-rose-500/10 border-t border-rose-500/20 text-rose-700 dark:text-rose-300 text-sm">
            <strong>{t("Error Details:")}</strong> {t(error)}
          </div>
        )}
      </div>
    </div>
    </ViewportPortal>
  );
}
