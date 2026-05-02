"use client";

import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  GitBranch,
  Globe2,
  Search,
} from "lucide-react";
import type {
  DeploymentStatus,
  FlattenedDeployment,
} from "@/data/deployments/deployment-data";
import { DeploymentCard } from "@/components/deployments/DeploymentCard";
import { getStatusPalette } from "@/data/deployments/deployment-data";
import { borderRadius } from "@/styles/border";
import { fontWeights } from "@/styles/typography";

type DateRangeFilter = "all" | "24h" | "3d" | "7d" | "30d";
type OpenFilter =
  | "date"
  | "project"
  | "environment"
  | "branch"
  | "status"
  | null;

const DATE_RANGE_OPTIONS: Array<{ value: DateRangeFilter; label: string }> = [
  { value: "all", label: "All time" },
  { value: "24h", label: "Last 24 hours" },
  { value: "3d", label: "Last 3 days" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

const STATUS_OPTIONS: DeploymentStatus[] = [
  "ready",
  "building",
  "queued",
  "failed",
];

function getDateRangeLabel(value: DateRangeFilter) {
  return (
    DATE_RANGE_OPTIONS.find((option) => option.value === value)?.label ||
    "All time"
  );
}

function getDateRangeThreshold(value: DateRangeFilter, referenceNow: number) {
  switch (value) {
    case "24h":
      return referenceNow - 24 * 60 * 60 * 1000;
    case "3d":
      return referenceNow - 3 * 24 * 60 * 60 * 1000;
    case "7d":
      return referenceNow - 7 * 24 * 60 * 60 * 1000;
    case "30d":
      return referenceNow - 30 * 24 * 60 * 60 * 1000;
    case "all":
    default:
      return null;
  }
}

function FilterDropdown({
  id,
  icon: Icon,
  value,
  badge,
  isOpen,
  onToggle,
  children,
}: {
  id: Exclude<OpenFilter, null>;
  icon: LucideIcon;
  value: string;
  badge?: string;
  isOpen: boolean;
  onToggle: (id: Exclude<OpenFilter, null>) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <button
        className="min-h-11 w-full flex items-center justify-between gap-3 cursor-pointer"
        type="button"
        onClick={() => onToggle(id)}
        style={{
          borderRadius: borderRadius.lg,
          padding: "0 13px",
          border: "1px solid var(--dashboard-border)",
          background: isOpen
            ? "color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent)"
            : "var(--dashboard-panel)",
          color: "var(--dashboard-text)",
        }}
      >
        <span className="inline-flex items-center gap-2.5 min-w-0">
          <Icon size={18} />
          <span
            className="type-body-sm overflow-hidden"
            style={{
              color: "var(--dashboard-text)",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
            }}
          >
            {value}
          </span>
        </span>
        <span
          className="inline-flex items-center gap-2"
          style={{
            flexShrink: 0,
          }}
        >
          {badge ? (
            <span
              className="min-h-6.5 rounded-full inline-flex items-center justify-center type-caption weight-bold"
              style={{
                padding: "0 9px",
                background:
                  "color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent)",
                border: "1px solid var(--dashboard-border)",
                color: "var(--dashboard-muted-strong)",
                lineHeight: 1,
              }}
            >
              {badge}
            </span>
          ) : null}
          <ChevronDown size={16} color="var(--dashboard-muted)" />
        </span>
      </button>

      {isOpen ? (
        <div
          className="absolute left-0 z-30 w-[min(320px,100%)] min-w-full p-2.5 rounded-4"
          style={{
            top: "calc(100% + 8px)",
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
            boxShadow:
              "0 6px 16px color-mix(in srgb, var(--dashboard-shadow) 52%, transparent)",
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

function SummaryPill({ label, value }: { label: string; value: string }) {
  return (
    <span
      className="inline-flex items-center justify-center gap-1.5 min-h-7 rounded-full type-body-sm"
      style={{
        padding: "0 10px",
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
        color: "var(--dashboard-muted-strong)",
        lineHeight: 1,
      }}
    >
      <strong
        className="weight-bold"
        style={{
          color: "var(--dashboard-text)",
        }}
      >
        {value}
      </strong>
      {label}
    </span>
  );
}

export function DeploymentsPageContent({
  rows,
  projectCount,
}: {
  rows: FlattenedDeployment[];
  projectCount: number;
}) {
  const filtersRef = useRef<HTMLDivElement | null>(null);
  const [openFilter, setOpenFilter] = useState<OpenFilter>(null);
  const [dateRange, setDateRange] = useState<DateRangeFilter>("all");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("all");
  const [selectedEnvironment, setSelectedEnvironment] = useState<string>("all");
  const [selectedBranch, setSelectedBranch] = useState<string>("all");
  const [selectedStatuses, setSelectedStatuses] = useState<DeploymentStatus[]>(
    [],
  );
  const [projectQuery, setProjectQuery] = useState("");

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      if (!filtersRef.current?.contains(target)) {
        setOpenFilter(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const referenceNow = rows.reduce((latest, row) => {
    return Math.max(latest, new Date(row.createdAtIso).getTime());
  }, 0);
  const dateThreshold = getDateRangeThreshold(dateRange, referenceNow);

  const projectOptions = Array.from(
    new Map(
      rows.map((row) => [
        row.projectId,
        {
          id: row.projectId,
          name: row.projectName,
        },
      ]),
    ).values(),
  );

  const environmentOptions = Array.from(
    new Set(rows.map((row) => row.environment)),
  );

  const baseRowsForBranchOptions = rows.filter((row) => {
    if (dateThreshold && new Date(row.createdAtIso).getTime() < dateThreshold) {
      return false;
    }

    if (selectedProjectId !== "all" && row.projectId !== selectedProjectId) {
      return false;
    }

    if (
      selectedEnvironment !== "all" &&
      row.environment !== selectedEnvironment
    ) {
      return false;
    }

    if (selectedStatuses.length > 0 && !selectedStatuses.includes(row.status)) {
      return false;
    }

    return true;
  });

  const branchOptions = Array.from(
    new Set(baseRowsForBranchOptions.map((row) => row.branch)),
  );

  const effectiveSelectedBranch =
    selectedBranch !== "all" && !branchOptions.includes(selectedBranch)
      ? "all"
      : selectedBranch;

  const filteredRows = rows.filter((row) => {
    if (dateThreshold && new Date(row.createdAtIso).getTime() < dateThreshold) {
      return false;
    }

    if (selectedProjectId !== "all" && row.projectId !== selectedProjectId) {
      return false;
    }

    if (
      selectedEnvironment !== "all" &&
      row.environment !== selectedEnvironment
    ) {
      return false;
    }

    if (
      effectiveSelectedBranch !== "all" &&
      row.branch !== effectiveSelectedBranch
    ) {
      return false;
    }

    if (selectedStatuses.length > 0 && !selectedStatuses.includes(row.status)) {
      return false;
    }

    return true;
  });

  const filteredProjectOptions = projectOptions.filter((project) =>
    project.name.toLowerCase().includes(projectQuery.toLowerCase().trim()),
  );

  const filteredReadyCount = filteredRows.filter(
    (row) => row.status === "ready",
  ).length;
  const filteredProductionCount = filteredRows.filter(
    (row) => row.environment === "Production",
  ).length;

  const currentProjectLabel =
    selectedProjectId === "all"
      ? "All projects..."
      : projectOptions.find((project) => project.id === selectedProjectId)
          ?.name || "All projects...";

  const currentEnvironmentLabel =
    selectedEnvironment === "all" ? "All environments" : selectedEnvironment;
  const currentBranchLabel =
    effectiveSelectedBranch === "all"
      ? "All branches"
      : effectiveSelectedBranch;
  const currentStatusLabel =
    selectedStatuses.length === 0
      ? "Status"
      : selectedStatuses.length === 1
        ? getStatusPalette(selectedStatuses[0]).label
        : `${selectedStatuses.length} statuses`;

  function toggleStatus(status: DeploymentStatus) {
    setSelectedStatuses((current) => {
      if (current.includes(status)) {
        return current.filter((item) => item !== status);
      }

      return [...current, status];
    });
  }

  return (
    <section className="grid gap-3.5 w-full" style={{ marginTop: 20 }}>
      <div
        className="grid gap-2.5"
        ref={filtersRef}
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
        }}
      >
        <FilterDropdown
          id="date"
          icon={CalendarRange}
          value={getDateRangeLabel(dateRange)}
          isOpen={openFilter === "date"}
          onToggle={(id) =>
            setOpenFilter((current) => (current === id ? null : id))
          }
        >
          <div className="grid gap-1.5">
            {DATE_RANGE_OPTIONS.map((option) => (
              <button
                className="min-h-9.5 rounded-3 flex items-center justify-between gap-3 cursor-pointer type-body-sm"
                key={option.value}
                type="button"
                onClick={() => {
                  setDateRange(option.value);
                  setOpenFilter(null);
                }}
                style={{
                  padding: "0 12px",
                  border: "1px solid var(--dashboard-border)",
                  background:
                    dateRange === option.value
                      ? "var(--dashboard-accent-soft)"
                      : "var(--dashboard-panel)",
                  color:
                    dateRange === option.value
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-text)",
                  fontWeight:
                    dateRange === option.value
                      ? fontWeights.bold
                      : fontWeights.medium,
                }}
              >
                {option.label}
                {dateRange === option.value ? <Check size={15} /> : null}
              </button>
            ))}
          </div>
        </FilterDropdown>

        <FilterDropdown
          id="project"
          icon={Search}
          value={currentProjectLabel}
          isOpen={openFilter === "project"}
          onToggle={(id) =>
            setOpenFilter((current) => (current === id ? null : id))
          }
        >
          <div className="grid gap-2">
            <input
              className="min-h-10 w-full rounded-3 type-body-sm"
              value={projectQuery}
              onChange={(event) => setProjectQuery(event.target.value)}
              placeholder="Search project"
              style={{
                padding: "0 12px",
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                outline: "none",
              }}
            />
            <button
              className="min-h-9.5 rounded-3 flex items-center justify-between cursor-pointer type-body-sm"
              type="button"
              onClick={() => {
                setSelectedProjectId("all");
                setOpenFilter(null);
              }}
              style={{
                padding: "0 12px",
                border: "1px solid var(--dashboard-border)",
                background:
                  selectedProjectId === "all"
                    ? "var(--dashboard-accent-soft)"
                    : "var(--dashboard-panel)",
                color:
                  selectedProjectId === "all"
                    ? "var(--dashboard-accent)"
                    : "var(--dashboard-text)",
                fontWeight:
                  selectedProjectId === "all"
                    ? fontWeights.bold
                    : fontWeights.medium,
              }}
            >
              All projects
              {selectedProjectId === "all" ? <Check size={15} /> : null}
            </button>
            <div className="grid gap-1.5 max-h-55 overflow-y-auto">
              {filteredProjectOptions.length > 0 ? (
                filteredProjectOptions.map((project) => (
                  <button
                    className="min-h-9.5 rounded-3 flex items-center justify-between cursor-pointer type-body-sm"
                    key={project.id}
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(project.id);
                      setOpenFilter(null);
                    }}
                    style={{
                      padding: "0 12px",
                      border: "1px solid var(--dashboard-border)",
                      background:
                        selectedProjectId === project.id
                          ? "var(--dashboard-accent-soft)"
                          : "var(--dashboard-panel)",
                      color:
                        selectedProjectId === project.id
                          ? "var(--dashboard-accent)"
                          : "var(--dashboard-text)",
                      fontWeight:
                        selectedProjectId === project.id
                          ? fontWeights.bold
                          : fontWeights.medium,
                    }}
                  >
                    {project.name}
                    {selectedProjectId === project.id ? (
                      <Check size={15} />
                    ) : null}
                  </button>
                ))
              ) : (
                <div
                  className="rounded-3 type-body-sm"
                  style={{
                    padding: "10px 12px",
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted)",
                  }}
                >
                  No projects found.
                </div>
              )}
            </div>
          </div>
        </FilterDropdown>

        <FilterDropdown
          id="environment"
          icon={Globe2}
          value={currentEnvironmentLabel}
          isOpen={openFilter === "environment"}
          onToggle={(id) =>
            setOpenFilter((current) => (current === id ? null : id))
          }
        >
          <div className="grid gap-1.5">
            {["all", ...environmentOptions].map((environment) => {
              const isActive = selectedEnvironment === environment;
              return (
                <button
                  className="min-h-9.5 rounded-3 flex items-center justify-between cursor-pointer type-body-sm"
                  key={environment}
                  type="button"
                  onClick={() => {
                    setSelectedEnvironment(environment);
                    setOpenFilter(null);
                  }}
                  style={{
                    padding: "0 12px",
                    border: "1px solid var(--dashboard-border)",
                    background: isActive
                      ? "var(--dashboard-accent-soft)"
                      : "var(--dashboard-panel)",
                    color: isActive
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-text)",
                    fontWeight: isActive
                      ? fontWeights.bold
                      : fontWeights.medium,
                  }}
                >
                  {environment === "all" ? "All environments" : environment}
                  {isActive ? <Check size={15} /> : null}
                </button>
              );
            })}
          </div>
        </FilterDropdown>

        <FilterDropdown
          id="branch"
          icon={GitBranch}
          value={currentBranchLabel}
          isOpen={openFilter === "branch"}
          onToggle={(id) =>
            setOpenFilter((current) => (current === id ? null : id))
          }
        >
          <div className="grid gap-1.5 max-h-65 overflow-y-auto">
            <button
              className="min-h-9.5 rounded-3 flex items-center justify-between cursor-pointer type-body-sm"
              type="button"
              onClick={() => {
                setSelectedBranch("all");
                setOpenFilter(null);
              }}
              style={{
                padding: "0 12px",
                border: "1px solid var(--dashboard-border)",
                background:
                  effectiveSelectedBranch === "all"
                    ? "var(--dashboard-accent-soft)"
                    : "var(--dashboard-panel)",
                color:
                  effectiveSelectedBranch === "all"
                    ? "var(--dashboard-accent)"
                    : "var(--dashboard-text)",
                fontWeight:
                  effectiveSelectedBranch === "all"
                    ? fontWeights.bold
                    : fontWeights.medium,
              }}
            >
              All branches
              {effectiveSelectedBranch === "all" ? <Check size={15} /> : null}
            </button>
            {branchOptions.map((branch) => (
              <button
                className="min-h-9.5 rounded-3 flex items-center justify-between cursor-pointer type-body-sm"
                key={branch}
                type="button"
                onClick={() => {
                  setSelectedBranch(branch);
                  setOpenFilter(null);
                }}
                style={{
                  padding: "0 12px",
                  border: "1px solid var(--dashboard-border)",
                  background:
                    effectiveSelectedBranch === branch
                      ? "var(--dashboard-accent-soft)"
                      : "var(--dashboard-panel)",
                  color:
                    effectiveSelectedBranch === branch
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-text)",
                  fontWeight:
                    effectiveSelectedBranch === branch
                      ? fontWeights.bold
                      : fontWeights.medium,
                }}
              >
                {branch}
                {effectiveSelectedBranch === branch ? (
                  <Check size={15} />
                ) : null}
              </button>
            ))}
          </div>
        </FilterDropdown>

        <FilterDropdown
          id="status"
          icon={CheckCircle2}
          value={currentStatusLabel}
          badge={`${filteredRows.length}/${rows.length}`}
          isOpen={openFilter === "status"}
          onToggle={(id) =>
            setOpenFilter((current) => (current === id ? null : id))
          }
        >
          <div className="grid gap-2">
            <div className="flex items-center justify-between gap-3">
              <button
                className="min-h-8.5 rounded-2.5 cursor-pointer type-body-sm"
                type="button"
                onClick={() => setSelectedStatuses([])}
                style={{
                  padding: "0 10px",
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                  color: "var(--dashboard-text)",
                }}
              >
                Reset
              </button>
              <span
                className="type-body-sm"
                style={{
                  color: "var(--dashboard-muted)",
                }}
              >
                {selectedStatuses.length === 0
                  ? "All statuses visible"
                  : "Multi-select"}
              </span>
            </div>
            {STATUS_OPTIONS.map((status) => {
              const palette = getStatusPalette(status);
              const isActive = selectedStatuses.includes(status);
              const matchCount = rows.filter(
                (row) => row.status === status,
              ).length;

              return (
                <button
                  className="min-h-10 rounded-3 flex items-center justify-between gap-3 cursor-pointer type-body-sm"
                  key={status}
                  type="button"
                  onClick={() => toggleStatus(status)}
                  style={{
                    padding: "0 12px",
                    border: `1px solid ${isActive ? palette.border : "var(--dashboard-border)"}`,
                    background: isActive
                      ? palette.background
                      : "var(--dashboard-panel)",
                    color: isActive ? palette.text : "var(--dashboard-text)",
                    fontWeight: isActive
                      ? fontWeights.bold
                      : fontWeights.medium,
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        background: palette.dot,
                      }}
                    />
                    {palette.label}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span
                      style={{
                        color: isActive
                          ? palette.text
                          : "var(--dashboard-muted)",
                      }}
                    >
                      {matchCount}
                    </span>
                    {isActive ? <Check size={15} /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </FilterDropdown>
      </div>

      <div className="flex items-center gap-2.5 flex-wrap">
        <SummaryPill label="projects" value={String(projectCount)} />
        <SummaryPill label="visible" value={String(filteredRows.length)} />
        <SummaryPill
          label="production"
          value={String(filteredProductionCount)}
        />
        <SummaryPill label="ready" value={String(filteredReadyCount)} />
      </div>

      <div className="grid gap-3">
        {filteredRows.length > 0 ? (
          filteredRows.map((row) => (
            <DeploymentCard key={`${row.projectId}-${row.id}`} row={row} />
          ))
        ) : (
          <div
            className="grid gap-1.5 rounded-4.5"
            style={{
              padding: "28px 18px",
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
              boxShadow:
                "0 4px 12px color-mix(in srgb, var(--dashboard-shadow) 42%, transparent)",
            }}
          >
            <strong
              className="type-body-strong"
              style={{
                color: "var(--dashboard-text)",
              }}
            >
              No deployments match the current filters.
            </strong>
            <p
              className="type-body-sm m-0"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              Try widening the date range or clearing one of the project,
              branch, or status filters.
            </p>
          </div>
        )}
      </div>

      <p
        className="type-body-sm m-0"
        style={{
          color: "var(--dashboard-muted)",
        }}
      >
        Every filter is live now. Project, environment, branch, status, and date
        range all update the deployment feed immediately.
      </p>
    </section>
  );
}
