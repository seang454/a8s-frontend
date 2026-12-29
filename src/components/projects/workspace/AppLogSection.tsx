"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { FileText, Search, ServerOff } from "lucide-react";
import { inferLogLevel } from "@/components/dashboard/workspace-pages/LogsSections.helpers";
import { EnterpriseLogViewer } from "@/components/logs/EnterpriseLogViewer";
import { LogLinesSkeleton } from "@/components/logs/LogLinesSkeleton";
import { AppProblemNotice } from "@/components/projects/workspace/AppProblemNotice";
import { ProblemBox } from "@/components/projects/workspace/ProblemBox";
import { useDiagnosis } from "@/lib/diagnosis";
import { EmptyState } from "@/components/ui/empty-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { fetchJson, useAppRuntime } from "@/lib/app-runtime";

/** What the app itself writes while it runs, or before it crashes. */
export function AppLogSection({ projectId }: { projectId: string }) {
  const { t } = useDashboardI18n();
  const [chosenPod, setChosenPod] = useState("");
  const [filter, setFilter] = useState("");
  const { data: runtime, error: runtimeError } = useAppRuntime(projectId);
  const diagnosis = useDiagnosis(
    projectId,
    runtime?.state === "CRASHING" || runtime?.state === "UPDATE_FAILING" || runtime?.state === "STARTING",
  );
  const pods = runtime?.pods ?? [];
  // The newest one, unless the user chose another that still exists
  const pod = pods.find((item) => item.name === chosenPod) ?? pods[0];
  const { data: log, error: logError } = useSWR<{ logs: string; error: string }>(
    pod ? `/api/projects/live/${encodeURIComponent(projectId)}/app-logs?podName=${encodeURIComponent(pod.name)}` : null,
    fetchJson,
    { refreshInterval: 5000, shouldRetryOnError: false },
  );

  const entries = useMemo(() => {
    const wanted = filter.trim().toLowerCase();
    return (log?.logs ?? "")
      .split(/\r?\n/)
      .map((message, index) => ({ id: String(index), timestamp: "", source: "app", level: inferLogLevel(message), message }))
      .filter((entry) => entry.message.trim() && entry.message.toLowerCase().includes(wanted));
  }, [filter, log?.logs]);

  const problem = logError instanceof Error ? logError.message : log?.error;
  let content;
  if ((!runtime && !runtimeError) || (pod && !log && !logError)) {
    content = <LogLinesSkeleton label={t("Loading the log...")} />;
  } else if (!pod) {
    content =
      runtime?.state === "NONE" ? (
        <EmptyState
          icon={FileText}
          title={t("The app is not installed yet")}
          description={t("Its log appears here as soon as it starts.")}
        />
      ) : (
        <EmptyState
          icon={ServerOff}
          title={t("The cluster does not answer")}
          description={t("The log of the app can only be read while your cluster is connected to A8S.")}
        />
      );
  } else if (entries.length === 0) {
    content = (
      <EmptyState
        icon={FileText}
        title={filter.trim() ? t("No line matches your search") : problem ? t("The log cannot be read") : t("The app has not written anything yet")}
        description={filter.trim() ? undefined : problem ? t(problem) : undefined}
      />
    );
  } else {
    content = <EnterpriseLogViewer entries={entries} height={520} showTimestamps={false} showSource={false} />;
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      {diagnosis?.source === "app" ? (
        <ProblemBox projectId={projectId} diagnosis={diagnosis} linkToLog={false} />
      ) : (
        <AppProblemNotice projectId={projectId} runtime={runtime} />
      )}
      <section className="a8s-glass-card grid grid-cols-1 gap-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="grid gap-0.5">
            <h2 className="m-0 text-[15px] font-semibold text-content">{t("App log")}</h2>
            <p className="m-0 text-[13px] text-muted">{t("The last 500 lines your app wrote. Updated every few seconds.")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pods.length > 1 && pod ? (
              <Select value={pod.name} onValueChange={setChosenPod}>
                <SelectTrigger size="sm" aria-label={t("Running copy")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pods.map((item) => (
                    <SelectItem key={item.name} value={item.name}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            <span className="relative">
              <Search size={14} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                aria-label={t("Search logs...")}
                placeholder={t("Search logs...")}
                className="h-9 w-56 max-w-full rounded-full border border-(--form-input-border) bg-(--form-input-bg) pl-8 pr-3 text-[13px] text-content outline-none focus-visible:border-(--dashboard-accent)"
              />
            </span>
          </div>
        </div>
        {content}
      </section>
    </div>
  );
}
