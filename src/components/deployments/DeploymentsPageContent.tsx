"use client";

import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  GitBranch,
  GitCommitHorizontal,
  Globe2,
  Search,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type {
  DeploymentStatus,
  FlattenedDeployment,
} from "@/components/deployments/deployment-data";
import { getStatusPalette } from "@/components/deployments/deployment-data";
import { getPublicAssetUrl } from "@/lib/assets";
import { fontWeights, typography } from "@/styles/typography";

type DateRangeFilter = "all" | "24h" | "3d" | "7d" | "30d";
type OpenFilter = "date" | "project" | "environment" | "branch" | "status" | null;

const DATE_RANGE_OPTIONS: Array<{ value: DateRangeFilter; label: string }> = [
  { value: "all", label: "All time" },
  { value: "24h", label: "Last 24 hours" },
  { value: "3d", label: "Last 3 days" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

const STATUS_OPTIONS: DeploymentStatus[] = ["ready", "building", "queued", "failed"];

function getDateRangeLabel(value: DateRangeFilter) {
  return DATE_RANGE_OPTIONS.find((option) => option.value === value)?.label || "All time";
}

function getDateRangeThreshold(value: DateRangeFilter) {
  const now = Date.now();

  switch (value) {
    case "24h":
      return now - 24 * 60 * 60 * 1000;
    case "3d":
      return now - 3 * 24 * 60 * 60 * 1000;
    case "7d":
      return now - 7 * 24 * 60 * 60 * 1000;
    case "30d":
      return now - 30 * 24 * 60 * 60 * 1000;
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
    <div
      style={{
        position: "relative",
      }}
    >
      <button
        type="button"
        onClick={() => onToggle(id)}
        style={{
          minHeight: 44,
          width: "100%",
          padding: "0 13px",
          borderRadius: 13,
          border: "1px solid var(--dashboard-border)",
          background: isOpen
            ? "color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent)"
            : "var(--dashboard-panel)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          color: "var(--dashboard-text)",
          cursor: "pointer",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            minWidth: 0,
          }}
        >
          <Icon size={18} />
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-text)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {value}
          </span>
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            flexShrink: 0,
          }}
        >
          {badge ? (
            <span
              style={{
                minHeight: 26,
                padding: "0 9px",
                borderRadius: 999,
                background: "color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent)",
                border: "1px solid var(--dashboard-border)",
                color: "var(--dashboard-muted-strong)",
                ...typography.caption,
                fontWeight: fontWeights.bold,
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
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            left: 0,
            zIndex: 30,
            width: "min(320px, 100%)",
            minWidth: "100%",
            padding: 10,
            borderRadius: 16,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
            boxShadow: "0 18px 34px var(--dashboard-shadow)",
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
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        minHeight: 28,
        padding: "0 10px",
        borderRadius: 999,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
        color: "var(--dashboard-muted-strong)",
        ...typography.bodySm,
      }}
    >
      <strong
        style={{
          color: "var(--dashboard-text)",
          fontWeight: fontWeights.bold,
        }}
      >
        {value}
      </strong>
      {label}
    </span>
  );
}

function DeploymentRow({ row }: { row: FlattenedDeployment }) {
  const status = getStatusPalette(row.status);
  const initials =
    row.author
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase())
      .join("")
      .slice(0, 2) || "A8";

  return (
    <Link
      href={`/deployments/${row.id}`}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        flexWrap: "wrap",
        padding: "10px 14px",
        borderTop: "1px solid var(--dashboard-border)",
        color: "inherit",
        textDecoration: "none",
      }}
    >
      <div
        style={{
          flex: "1 1 142px",
          minWidth: 0,
          display: "grid",
          gap: 3,
        }}
      >
        <strong
          style={{
            ...typography.bodyStrong,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: 13,
          }}
        >
          {row.id}
        </strong>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 7,
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted)",
              fontSize: 12,
            }}
          >
            {row.environment}
          </span>
          {row.isCurrent ? (
            <span
              style={{
                minHeight: 20,
                padding: "0 8px",
                borderRadius: 999,
                background: "color-mix(in srgb, #2670ff 14%, transparent)",
                border: "1px solid color-mix(in srgb, #2670ff 34%, var(--dashboard-border) 66%)",
                color: "#4a97ff",
                ...typography.caption,
                fontWeight: fontWeights.bold,
                fontSize: 11,
              }}
            >
              Current
            </span>
          ) : null}
        </div>
      </div>

      <div
        style={{
          flex: "0 1 112px",
          minWidth: 96,
          display: "grid",
          gap: 3,
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            ...typography.bodyStrong,
            color: status.text,
            fontSize: 13,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              background: status.dot,
              boxShadow: `0 0 0 2px color-mix(in srgb, ${status.dot} 16%, transparent)`,
            }}
          />
          {status.label}
        </span>
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
            fontSize: 12,
          }}
        >
          {row.duration}
        </span>
      </div>

      <div
        style={{
          flex: "1 1 200px",
          minWidth: 0,
          display: "grid",
          gap: 3,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            minWidth: 0,
          }}
        >
          <span
            style={{
              width: 22,
              height: 14,
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <Image
              src={getPublicAssetUrl("/logo/Logo.svg")}
              alt="A8S"
              width={22}
              height={14}
              sizes="22px"
              style={{ width: "22px", height: "14px", objectFit: "contain" }}
            />
          </span>
          <strong
            style={{
              ...typography.bodyStrong,
              minWidth: 0,
              color: "var(--dashboard-text)",
              fontSize: 13,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {row.projectName}
          </strong>
        </div>
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
            fontSize: 12,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {row.domain}
        </span>
      </div>

      <div
        style={{
          flex: "1 1 224px",
          minWidth: 0,
          display: "grid",
          gap: 3,
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            minWidth: 0,
            ...typography.bodySm,
            color: "var(--dashboard-text)",
            fontSize: 12.5,
          }}
        >
          <GitBranch size={14} />
          <span
            style={{
              minWidth: 0,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {row.branch}
          </span>
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            minWidth: 0,
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
            fontSize: 12.5,
          }}
        >
          <GitCommitHorizontal size={14} />
          <span
            style={{
              minWidth: 0,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {row.commit} {row.message}
          </span>
        </span>
      </div>

      <div
        style={{
          flex: "0 1 152px",
          minWidth: 132,
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 7,
          marginLeft: "auto",
        }}
      >
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
            whiteSpace: "nowrap",
            fontSize: 12,
          }}
        >
          {row.createdAt}
        </span>
        <span
          style={{
            width: 24,
            height: 24,
            borderRadius: 999,
            display: "grid",
            placeItems: "center",
            background:
              "radial-gradient(circle at 30% 30%, #7ec3ff 0%, #3779ff 46%, #1941c4 100%)",
            color: "#ffffff",
            ...typography.caption,
            fontWeight: fontWeights.bold,
            fontSize: 11,
          }}
        >
          {initials}
        </span>
      </div>
    </Link>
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
  const [selectedStatuses, setSelectedStatuses] = useState<DeploymentStatus[]>([]);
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

  const dateThreshold = getDateRangeThreshold(dateRange);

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

    if (selectedEnvironment !== "all" && row.environment !== selectedEnvironment) {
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

    if (selectedEnvironment !== "all" && row.environment !== selectedEnvironment) {
      return false;
    }

    if (effectiveSelectedBranch !== "all" && row.branch !== effectiveSelectedBranch) {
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

  const filteredReadyCount = filteredRows.filter((row) => row.status === "ready").length;
  const filteredProductionCount = filteredRows.filter(
    (row) => row.environment === "Production",
  ).length;

  const currentProjectLabel =
    selectedProjectId === "all"
      ? "All projects..."
      : projectOptions.find((project) => project.id === selectedProjectId)?.name ||
        "All projects...";

  const currentEnvironmentLabel =
    selectedEnvironment === "all" ? "All environments" : selectedEnvironment;
  const currentBranchLabel =
    effectiveSelectedBranch === "all" ? "All branches" : effectiveSelectedBranch;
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
    <section
      style={{
        display: "grid",
        gap: 14,
        width: "100%",
      }}
    >
      <div
        ref={filtersRef}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 10,
        }}
      >
        <FilterDropdown
          id="date"
          icon={CalendarRange}
          value={getDateRangeLabel(dateRange)}
          isOpen={openFilter === "date"}
          onToggle={(id) => setOpenFilter((current) => (current === id ? null : id))}
        >
          <div style={{ display: "grid", gap: 6 }}>
            {DATE_RANGE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setDateRange(option.value);
                  setOpenFilter(null);
                }}
                style={{
                  minHeight: 38,
                  padding: "0 12px",
                  borderRadius: 12,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    dateRange === option.value
                      ? "var(--dashboard-accent-soft)"
                      : "var(--dashboard-panel)",
                  color:
                    dateRange === option.value
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-text)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  cursor: "pointer",
                  ...typography.bodySm,
                  fontWeight: dateRange === option.value ? fontWeights.bold : fontWeights.medium,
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
          onToggle={(id) => setOpenFilter((current) => (current === id ? null : id))}
        >
          <div style={{ display: "grid", gap: 8 }}>
            <input
              value={projectQuery}
              onChange={(event) => setProjectQuery(event.target.value)}
              placeholder="Search project"
              style={{
                minHeight: 40,
                width: "100%",
                padding: "0 12px",
                borderRadius: 12,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                outline: "none",
                ...typography.bodySm,
              }}
            />
            <button
              type="button"
              onClick={() => {
                setSelectedProjectId("all");
                setOpenFilter(null);
              }}
              style={{
                minHeight: 38,
                padding: "0 12px",
                borderRadius: 12,
                border: "1px solid var(--dashboard-border)",
                background:
                  selectedProjectId === "all"
                    ? "var(--dashboard-accent-soft)"
                    : "var(--dashboard-panel)",
                color:
                  selectedProjectId === "all"
                    ? "var(--dashboard-accent)"
                    : "var(--dashboard-text)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "pointer",
                ...typography.bodySm,
                fontWeight:
                  selectedProjectId === "all" ? fontWeights.bold : fontWeights.medium,
              }}
            >
              All projects
              {selectedProjectId === "all" ? <Check size={15} /> : null}
            </button>
            <div style={{ display: "grid", gap: 6, maxHeight: 220, overflowY: "auto" }}>
              {filteredProjectOptions.length > 0 ? (
                filteredProjectOptions.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(project.id);
                      setOpenFilter(null);
                    }}
                    style={{
                      minHeight: 38,
                      padding: "0 12px",
                      borderRadius: 12,
                      border: "1px solid var(--dashboard-border)",
                      background:
                        selectedProjectId === project.id
                          ? "var(--dashboard-accent-soft)"
                          : "var(--dashboard-panel)",
                      color:
                        selectedProjectId === project.id
                          ? "var(--dashboard-accent)"
                          : "var(--dashboard-text)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                      ...typography.bodySm,
                      fontWeight:
                        selectedProjectId === project.id
                          ? fontWeights.bold
                          : fontWeights.medium,
                    }}
                  >
                    {project.name}
                    {selectedProjectId === project.id ? <Check size={15} /> : null}
                  </button>
                ))
              ) : (
                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: 12,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted)",
                    ...typography.bodySm,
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
          onToggle={(id) => setOpenFilter((current) => (current === id ? null : id))}
        >
          <div style={{ display: "grid", gap: 6 }}>
            {["all", ...environmentOptions].map((environment) => {
              const isActive = selectedEnvironment === environment;
              return (
                <button
                  key={environment}
                  type="button"
                  onClick={() => {
                    setSelectedEnvironment(environment);
                    setOpenFilter(null);
                  }}
                  style={{
                    minHeight: 38,
                    padding: "0 12px",
                    borderRadius: 12,
                    border: "1px solid var(--dashboard-border)",
                    background: isActive ? "var(--dashboard-accent-soft)" : "var(--dashboard-panel)",
                    color: isActive ? "var(--dashboard-accent)" : "var(--dashboard-text)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    cursor: "pointer",
                    ...typography.bodySm,
                    fontWeight: isActive ? fontWeights.bold : fontWeights.medium,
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
          onToggle={(id) => setOpenFilter((current) => (current === id ? null : id))}
        >
          <div style={{ display: "grid", gap: 6, maxHeight: 260, overflowY: "auto" }}>
            <button
              type="button"
              onClick={() => {
                setSelectedBranch("all");
                setOpenFilter(null);
              }}
              style={{
                minHeight: 38,
                padding: "0 12px",
                borderRadius: 12,
                border: "1px solid var(--dashboard-border)",
                background:
                  effectiveSelectedBranch === "all"
                    ? "var(--dashboard-accent-soft)"
                    : "var(--dashboard-panel)",
                color:
                  effectiveSelectedBranch === "all"
                    ? "var(--dashboard-accent)"
                    : "var(--dashboard-text)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "pointer",
                ...typography.bodySm,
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
                key={branch}
                type="button"
                onClick={() => {
                  setSelectedBranch(branch);
                  setOpenFilter(null);
                }}
                style={{
                  minHeight: 38,
                  padding: "0 12px",
                  borderRadius: 12,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    effectiveSelectedBranch === branch
                      ? "var(--dashboard-accent-soft)"
                      : "var(--dashboard-panel)",
                  color:
                    effectiveSelectedBranch === branch
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-text)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  ...typography.bodySm,
                  fontWeight:
                    effectiveSelectedBranch === branch
                      ? fontWeights.bold
                      : fontWeights.medium,
                }}
              >
                {branch}
                {effectiveSelectedBranch === branch ? <Check size={15} /> : null}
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
          onToggle={(id) => setOpenFilter((current) => (current === id ? null : id))}
        >
          <div style={{ display: "grid", gap: 8 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedStatuses([])}
                style={{
                  minHeight: 34,
                  padding: "0 10px",
                  borderRadius: 10,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                  color: "var(--dashboard-text)",
                  cursor: "pointer",
                  ...typography.bodySm,
                }}
              >
                Reset
              </button>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                {selectedStatuses.length === 0 ? "All statuses visible" : "Multi-select"}
              </span>
            </div>
            {STATUS_OPTIONS.map((status) => {
              const palette = getStatusPalette(status);
              const isActive = selectedStatuses.includes(status);
              const matchCount = rows.filter((row) => row.status === status).length;

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => toggleStatus(status)}
                  style={{
                    minHeight: 40,
                    padding: "0 12px",
                    borderRadius: 12,
                    border: `1px solid ${isActive ? palette.border : "var(--dashboard-border)"}`,
                    background: isActive ? palette.background : "var(--dashboard-panel)",
                    color: isActive ? palette.text : "var(--dashboard-text)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    cursor: "pointer",
                    ...typography.bodySm,
                    fontWeight: isActive ? fontWeights.bold : fontWeights.medium,
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 999,
                        background: palette.dot,
                      }}
                    />
                    {palette.label}
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        color: isActive ? palette.text : "var(--dashboard-muted)",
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

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <SummaryPill label="projects" value={String(projectCount)} />
        <SummaryPill label="visible" value={String(filteredRows.length)} />
        <SummaryPill label="production" value={String(filteredProductionCount)} />
        <SummaryPill label="ready" value={String(filteredReadyCount)} />
      </div>

      <div
        style={{
          borderRadius: 18,
          border: "1px solid var(--dashboard-border)",
          background: "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
          boxShadow: "0 16px 32px var(--dashboard-shadow)",
          overflow: "hidden",
        }}
      >
        {filteredRows.length > 0 ? (
          filteredRows.map((row) => (
            <DeploymentRow key={`${row.projectId}-${row.id}`} row={row} />
          ))
        ) : (
          <div
            style={{
              padding: "28px 18px",
              display: "grid",
              gap: 6,
            }}
          >
            <strong
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
              }}
            >
              No deployments match the current filters.
            </strong>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              Try widening the date range or clearing one of the project, branch, or status filters.
            </p>
          </div>
        )}
      </div>

      <p
        style={{
          ...typography.bodySm,
          margin: 0,
          color: "var(--dashboard-muted)",
        }}
      >
        Every filter is live now. Project, environment, branch, status, and date range all update the deployment feed immediately.
      </p>
    </section>
  );
}
