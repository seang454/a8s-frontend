"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Search } from "lucide-react";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
  LiveMicroserviceProjectRecord,
  LiveMonolithProjectDetailRecord,
} from "@/types/live-project";
import {
  EmptySection,
  WorkspaceStat,
  WorkspaceSectionHeader,
  WorkspaceSurface,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type LogEntry = {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error" | "success";
  source: string;
  message: string;
};

type EntryState = {
  templateSignature: string;
  entries: LogEntry[];
};

function levelTone(level: LogEntry["level"]) {
  switch (level) {
    case "warn":
      return "#f3b23c";
    case "error":
      return "#ff6b6b";
    case "success":
      return "#45d0bd";
    default:
      return "var(--dashboard-muted-strong)";
  }
}

function buildLogTemplates({
  databaseDeployments,
  monolithDetail,
  microserviceProject,
}: {
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  if (databaseDeployments.length > 0) {
    const latest = databaseDeployments[0];
    return [
      ["proxy", "info", `Accepted connection for ${latest.databaseName} on ${latest.serviceHost || "pending-host"}:${latest.servicePort || "pending-port"}`],
      ["sql", "success", `SELECT count(*) FROM ${latest.databaseName}.health_checks completed in 12ms`],
      ["driver", "info", `Client authenticated as ${latest.username}`],
      ["audit", "warn", `Credential fetch requested for ${latest.releaseName}`],
      ["query", "success", `INSERT batch committed on ${latest.releaseName}`],
      ["policy", "info", `Network policy ${latest.networkPolicyEnabled ? "verified" : "not enabled"} for namespace ${latest.namespace}`],
    ] as const;
  }

  if (monolithDetail) {
    const latestRelease = monolithDetail.releases[0] || null;
    return [
      ["ingress", "info", `Traffic routed to ${monolithDetail.project.deployUrl || "pending-url"}`],
      ["build", "success", `Release ${latestRelease?.versionTag || latestRelease?.versionName || latestRelease?.appName || "pending"} passed smoke checks`],
      ["webhook", "info", `Webhook trigger received for branch ${monolithDetail.project.branch || "main"}`],
      ["deploy", "warn", `Rollout status ${latestRelease?.status || "PENDING"} on port ${latestRelease?.appPort || monolithDetail.project.appPort || "pending"}`],
      ["runtime", "success", "Application health endpoint returned 200 OK"],
      ["release", "info", `Auto deploy ${monolithDetail.project.autoDeployEnabled ? "enabled" : "disabled"}`],
    ] as const;
  }

  if (microserviceProject) {
    return microserviceProject.services.flatMap((service) => [
      [service.name, "info", `Dispatching request to ${service.name}`],
      [service.name, "success", `Service ${service.name} responded in ${12 + service.name.length}ms`],
      [service.name, "warn", `Dependency graph includes ${service.dependsOn.length} linked service(s)`],
    ]) as ReadonlyArray<readonly [string, LogEntry["level"], string]>;
  }

  return [] as const;
}

function buildSeedEntries(
  templates: ReadonlyArray<readonly [string, LogEntry["level"], string]>,
) {
  return templates.slice(0, Math.min(templates.length, 4)).map(
    ([source, level, message], index) => ({
      id: `seed-${index}`,
      timestamp: new Date(Date.now() - (4 - index) * 15000).toLocaleTimeString(),
      source,
      level,
      message,
    }),
  );
}

export function ProjectLogsSection({
  databaseDeployments,
  monolithDetail,
  microserviceProject,
}: {
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  const templates = useMemo(
    () =>
      buildLogTemplates({
        databaseDeployments,
        monolithDetail,
        microserviceProject,
      }),
    [databaseDeployments, monolithDetail, microserviceProject],
  );
  const templateSignature = useMemo(
    () =>
      templates
        .map(([source, level, message]) => `${source}\u001f${level}\u001f${message}`)
        .join("\u001e"),
    [templates],
  );
  const seedEntries = useMemo(() => buildSeedEntries(templates), [templates]);
  const [entryState, setEntryState] = useState<EntryState>(() => ({
    templateSignature,
    entries: seedEntries,
  }));
  const [streaming, setStreaming] = useState(true);
  const [filter, setFilter] = useState("");
  const counterRef = useRef(0);
  const logViewportRef = useRef<HTMLDivElement | null>(null);
  const entries =
    entryState.templateSignature === templateSignature
      ? entryState.entries
      : seedEntries;

  useEffect(() => {
    counterRef.current = entries.length;
  }, [entries.length]);

  useEffect(() => {
    if (!streaming || templates.length === 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setEntryState((currentState) => {
        const currentEntries =
          currentState.templateSignature === templateSignature
            ? currentState.entries
            : seedEntries;
        counterRef.current += 1;
        const template = templates[counterRef.current % templates.length];
        const nextEntry: LogEntry = {
          id: `live-${counterRef.current}`,
          timestamp: new Date().toLocaleTimeString(),
          source: template[0],
          level: template[1],
          message: template[2],
        };
        return {
          templateSignature,
          entries: [...currentEntries.slice(-29), nextEntry],
        };
      });
    }, 1800);

    return () => window.clearInterval(timer);
  }, [seedEntries, streaming, templateSignature, templates]);

  useEffect(() => {
    const element = logViewportRef.current;
    if (!element) {
      return;
    }

    element.scrollTop = element.scrollHeight;
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const normalizedFilter = filter.trim().toLowerCase();
    if (!normalizedFilter) {
      return entries;
    }

    return entries.filter((entry) =>
      `${entry.source} ${entry.message} ${entry.level}`
        .toLowerCase()
        .includes(normalizedFilter),
    );
  }, [entries, filter]);

  if (templates.length === 0) {
    return (
      <EmptySection
        title="No live logs available"
        body="This project does not have a log stream source yet."
      />
    );
  }

  return (
    <div className="grid gap-4">
      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
        }}
      >
        <WorkspaceStat label="Entries" value={entries.length} description="Lines currently buffered" />
        <WorkspaceStat label="Stream" value={streaming ? "Live" : "Paused"} description="Mock realtime feed status" />
        <WorkspaceStat label="Filter" value={filter.trim() ? filteredEntries.length : "All"} description="Visible matching records" />
      </div>

      <WorkspaceSurface className="grid gap-4" padding="16px">
        <WorkspaceSectionHeader
          title="Live request and platform log stream"
          description="Realtime request, deployment, and health events for this project. Backend streaming is mocked until the log API is wired."
          actions={
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setStreaming((current) => !current)}
                style={actionButtonStyle()}
              >
                {streaming ? <Pause size={14} /> : <Play size={14} />}
                {streaming ? "Pause" : "Resume"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setEntryState({
                    templateSignature,
                    entries: [],
                  })
                }
                style={actionButtonStyle()}
              >
                <RotateCcw size={14} />
                Clear
              </button>
            </div>
          }
        />

        <div
          className="grid gap-4"
          style={{
            minHeight: 500,
            gridTemplateRows: "auto minmax(0, 1fr)",
          }}
        >
          <div className="relative">
            <Search
              size={16}
              style={{
                position: "absolute",
                left: 12,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--dashboard-muted)",
              }}
            />
            <input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Filter request, query, and platform logs..."
              style={{
                width: "100%",
                minHeight: 40,
                padding: "0 14px 0 38px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel-soft)",
                color: "var(--dashboard-text)",
                outline: "none",
                fontSize: 14,
              }}
            />
          </div>

          <div
            ref={logViewportRef}
            className="grid gap-2"
            style={{
              height: 420,
              overflowY: "scroll",
              overscrollBehavior: "contain",
              scrollbarGutter: "stable",
              padding: "8px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel-soft)",
              alignContent: "start",
            }}
          >
            {filteredEntries.map((entry) => (
              <div
                key={entry.id}
                className="grid gap-1"
                style={{
                  minHeight: 58,
                  padding: "10px 12px",
                  borderRadius: borderRadius.md,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                }}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {entry.timestamp}
                  </span>
                  <span
                    style={{
                      ...typography.caption,
                      color: levelTone(entry.level),
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                    }}
                  >
                    {entry.level}
                  </span>
                  <span style={{ ...typography.caption, color: "var(--dashboard-muted-strong)" }}>
                    {entry.source}
                  </span>
                </div>
                <span
                  style={{
                    ...typography.bodySm,
                    color: "var(--dashboard-text)",
                    fontFamily:
                      'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                  }}
                >
                  {entry.message}
                </span>
              </div>
            ))}
            {filteredEntries.length === 0 ? (
              <div
                className="grid place-items-center"
                style={{ minHeight: 160, color: "var(--dashboard-muted)" }}
              >
                No logs match the current filter.
              </div>
            ) : null}
          </div>
        </div>
      </WorkspaceSurface>
    </div>
  );
}
