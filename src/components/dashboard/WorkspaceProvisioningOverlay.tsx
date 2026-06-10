"use client";

import { useEffect, useRef, useState } from "react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { setWorkspaceState, ProvisioningStatus } from "@/store/slices/workspace-slice";
import { LocalizedText } from "@/components/LocalizedText";
import { borderRadius } from "@/styles/border";
import { Loader2, Terminal, AlertCircle } from "lucide-react";
import { preloadProjects } from "@/hooks/use-projects";

export function WorkspaceProvisioningOverlay() {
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
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-md transition-all duration-500">
      <div 
        className="w-full max-w-2xl overflow-hidden shadow-2xl border border-white/10"
        style={{ 
          background: "linear-gradient(180deg, #121212 0%, #080808 100%)",
          borderRadius: borderRadius.xxl,
        }}
      >
        {/* Header */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-orange-500/10">
              <Terminal className="w-5 h-5 text-orange-500" />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg m-0 leading-tight">
                <LocalizedText text="Setting up your Workspace" />
              </h2>
              <p className="text-white/40 text-base m-0 mt-1">
                <LocalizedText text="We're preparing your Kubernetes environment and observability tools." />
              </p>
            </div>
          </div>
          {provisioningStatus === "PROVISIONING" ? (
            <Loader2 className="w-5 h-5 text-orange-500 animate-spin" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-500" />
          )}
        </div>

        {/* Log Terminal */}
        <div 
          ref={scrollRef}
          className="p-4 h-64 overflow-y-auto font-mono text-base bg-black/40"
          style={{ scrollBehavior: "smooth" }}
        >
          {logs.length === 0 && (
            <div className="text-white/20 italic">
              <LocalizedText text="Establishing connection to provisioning stream..." />
            </div>
          )}
          {logs.map((log, i) => (
            <div key={i} className="mb-1.5 flex gap-3 animate-in fade-in slide-in-from-left-2 duration-300">
              <span className="text-white/20 select-none">
                {new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}
              </span>
              <span className={
                log.level === "error" ? "text-red-400" : 
                log.level === "warn" ? "text-yellow-400" : 
                "text-white/80"
              }>
                {log.message}
              </span>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-6 bg-white/5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex -space-x-2">
               {[0, 1, 2].map(i => (
                 <div key={i} className={`w-2 h-2 rounded-full ${i === 0 ? 'bg-orange-500' : 'bg-white/10'}`} />
               ))}
            </div>
            <span className="text-base text-white/40 uppercase tracking-widest font-bold">
              {progressText}
            </span>
          </div>
          
          {provisioningStatus === "FAILED" && (
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-red-500/10 text-red-500 border border-red-500/20 rounded-lg text-base font-bold hover:bg-red-500/20 transition-colors"
            >
              <LocalizedText text="Retry Connection" />
            </button>
          )}

          {provisioningStatus === "PROVISIONING" && (
             <div className="text-base text-white/30 italic">
               <LocalizedText text="This usually takes about 60 seconds." />
             </div>
          )}
        </div>

        {error && provisioningStatus === "FAILED" && (
          <div className="p-4 bg-red-500/10 border-t border-red-500/20 text-red-400 text-base">
            <strong>Error Details:</strong> {error}
          </div>
        )}
      </div>
    </div>
  );
}
