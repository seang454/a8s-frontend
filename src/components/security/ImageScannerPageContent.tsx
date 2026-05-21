"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  Database,
  Download,
  Filter,
  GitBranch,
  History,
  LoaderCircle,
  Lock,
  Plus,
  RefreshCcw,
  Rocket,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  buildExternalImageReference,
  buildGitImageReference,
  createDefaultImageScannerState,
  createImageScannerEnvVar,
  deriveDeployDraftFromResult,
  getFixCoveragePercent,
  imageScannerScanLogs,
  readImageScannerState,
  summarizeSeverityCount,
  writeImageScannerState,
} from "@/lib/image-scanner";
import {
  buildScanRequestFromSource,
  createImageScannerScan,
  getImageScannerScan,
  loadImageScannerImages,
  loadImageScannerScanHistory,
  type ImageScannerScanApiResult,
} from "@/lib/image-scanner-client";
import { borderRadius } from "@/styles/border";
import { fontWeights } from "@/styles/typography";
import type {
  ExternalRegistryDraft,
  GitRepositoryDraft,
  HarborImageRecord,
  ImageScannerDeployDraft,
  ImageScannerEnvironmentVariable,
  ImageScannerHarborFilter,
  ImageScannerSeverity,
  ImageScannerSourceKind,
  ImageScannerStage,
  ImageScannerWorkspaceState,
} from "@/types/image-scanner";

const sourceOptions: Array<{
  id: ImageScannerSourceKind;
  label: string;
  icon: typeof Database;
}> = [
  { id: "harbor", label: "Harbor Registry", icon: Box },
  { id: "external", label: "External Registry", icon: Download },
  { id: "git", label: "Git Repository", icon: GitBranch },
];

const severityLabels: Record<ImageScannerSeverity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

const harborFilterLabels: Record<ImageScannerHarborFilter, string> = {
  all: "All",
  production: "Production",
  staging: "Staging",
  alpine: "Alpine",
  "never-scanned": "Never scanned",
};

const IMAGE_SCAN_POLL_INTERVAL_MS = 3000;
const IMAGE_SCAN_MAX_POLLS = 160;

const vulnerabilityFilterOrder = [
  "all",
  "critical",
  "high",
  "medium",
  "low",
  "fixable",
] as const;

type VulnerabilityFilter = (typeof vulnerabilityFilterOrder)[number];
type ImageScannerPrimaryTab = "scan" | "history";

const primaryTabOptions: Array<{
  id: ImageScannerPrimaryTab;
  label: string;
  icon: typeof Search;
}> = [
  { id: "scan", label: "Scan images", icon: Search },
  { id: "history", label: "Scan history", icon: History },
];

function getStageIndex(stage: ImageScannerStage) {
  switch (stage) {
    case "source":
      return 1;
    case "scanning":
      return 2;
    case "results":
      return 3;
    case "deploy":
      return 4;
    default:
      return 1;
  }
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function severityTone(severity: ImageScannerSeverity) {
  switch (severity) {
    case "critical":
      return {
        text: "#dc4b24",
        border: "rgba(220, 75, 36, 0.28)",
        background: "rgba(220, 75, 36, 0.08)",
      };
    case "high":
      return {
        text: "#ec7a21",
        border: "rgba(236, 122, 33, 0.26)",
        background: "rgba(236, 122, 33, 0.08)",
      };
    case "medium":
      return {
        text: "#d39a24",
        border: "rgba(211, 154, 36, 0.26)",
        background: "rgba(211, 154, 36, 0.08)",
      };
    case "low":
      return {
        text: "#3d9e58",
        border: "rgba(61, 158, 88, 0.24)",
        background: "rgba(61, 158, 88, 0.08)",
      };
    default:
      return {
        text: "var(--dashboard-text)",
        border: "var(--dashboard-border)",
        background: "var(--dashboard-panel)",
      };
  }
}

function actionButtonStyle(primary: boolean) {
  return {
    minHeight: 40,
    padding: "0 16px",
    borderRadius: borderRadius.lg,
    border: primary ? "none" : "1px solid var(--dashboard-border)",
    background: primary
      ? "linear-gradient(135deg, var(--dashboard-accent), color-mix(in srgb, var(--dashboard-accent) 82%, #ff9a56 18%))"
      : "var(--dashboard-panel)",
    color: primary ? "#fff7ed" : "var(--dashboard-muted-strong)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    fontSize: 13,
    fontWeight: fontWeights.semibold,
    textDecoration: "none",
    cursor: "pointer",
    boxShadow: primary
      ? "0 6px 14px color-mix(in srgb, var(--dashboard-accent) 14%, transparent)"
      : "none",
  } as const;
}

function cardStyle() {
  return {
    borderRadius: "18px",
    border: "1px solid var(--dashboard-border)",
    background:
      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, white 8%) 100%)",
    boxShadow:
      "0 8px 22px color-mix(in srgb, var(--dashboard-shadow) 14%, transparent)",
  } as const;
}

function inputStyle() {
  return {
    width: "100%",
    minHeight: 46,
    borderRadius: borderRadius.lg,
    border: "1px solid var(--dashboard-border)",
    background:
      "color-mix(in srgb, var(--dashboard-panel-soft) 72%, #ffffff 28%)",
    color: "var(--dashboard-text)",
    padding: "0 14px",
    fontSize: 14,
    outline: "none",
  } as const;
}

function pageHeadingStyle() {
  return {
    color: "var(--dashboard-text)",
    fontSize: "clamp(22px, 3vw, 30px)",
    lineHeight: 1.08,
    letterSpacing: "-0.03em",
  } as const;
}

function sectionTitleStyle() {
  return {
    color: "var(--dashboard-text)",
    fontSize: 22,
  } as const;
}

function Stepper({ stage }: { stage: ImageScannerStage }) {
  const activeIndex = getStageIndex(stage);
  const steps = [
    { number: 1, label: "Select source" },
    { number: 2, label: "Build & Scan" },
    { number: 3, label: "Results" },
    { number: 4, label: "Deploy" },
  ];

  return (
    <div
      className="flex items-center gap-2.5 flex-wrap"
      style={{
        color: "var(--dashboard-text)",
      }}
    >
      {steps.map((step, index) => {
        const completed = activeIndex > step.number;
        const active = activeIndex === step.number;
        const muted = !completed && !active;
        return (
          <div
            key={step.number}
            className="flex items-center gap-2.5"
            style={{ minWidth: 0 }}
          >
            <span
              className="inline-flex items-center justify-center"
              style={{
                width: 28,
                height: 28,
                borderRadius: borderRadius.circle,
                border: `1px solid ${
                  completed || active
                    ? "color-mix(in srgb, var(--dashboard-accent) 48%, transparent)"
                    : "var(--dashboard-border)"
                }`,
                background: completed
                  ? "var(--dashboard-accent)"
                  : active
                    ? "color-mix(in srgb, var(--dashboard-accent-soft) 78%, white 22%)"
                    : "var(--dashboard-panel)",
                color: completed
                  ? "#fff7ed"
                  : active
                    ? "var(--dashboard-accent)"
                    : "var(--dashboard-muted)",
                fontSize: 12,
                fontWeight: fontWeights.bold,
                flexShrink: 0,
              }}
            >
              {completed ? <Check size={13} /> : step.number}
            </span>
            <span
              className="type-body-sm"
              style={{
                color: muted
                  ? "var(--dashboard-muted-strong)"
                  : "var(--dashboard-text)",
                whiteSpace: "nowrap",
                fontSize: 13,
              }}
            >
              {step.label}
            </span>
            {index < steps.length - 1 ? (
              <span
                style={{
                  width: 24,
                  height: 1,
                  background:
                    activeIndex > step.number
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-border)",
                  flexShrink: 0,
                }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-2">
      <div className="grid gap-1">
        <span
          className="type-caption uppercase"
          style={{
            color: "var(--dashboard-muted-strong)",
            letterSpacing: "0.08em",
          }}
        >
          {label}
          {required ? " *" : ""}
        </span>
        {hint ? (
          <span
            className="type-caption"
            style={{
              color: "var(--dashboard-muted)",
              letterSpacing: 0,
              textTransform: "none",
            }}
          >
            {hint}
          </span>
        ) : null}
      </div>
      {children}
      <span
        className="type-caption"
        style={{
          minHeight: 18,
          color: error ? "#dc4b24" : "transparent",
          letterSpacing: 0,
          textTransform: "none",
        }}
      >
        {error || "placeholder"}
      </span>
    </label>
  );
}

function MetaChip({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5"
      style={{
        minHeight: 22,
        padding: "0 8px",
        borderRadius: borderRadius.md,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
        color: "var(--dashboard-muted-strong)",
        fontSize: 11.5,
      }}
    >
      {children}
    </span>
  );
}

function HarborImageCard({
  image,
  selected,
  onSelect,
}: {
  image: HarborImageRecord;
  selected: boolean;
  onSelect: () => void;
}) {
  const hasScan = Boolean(image.lastScannedAtIso);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="grid gap-4 text-left cursor-pointer"
      style={{
        ...cardStyle(),
        padding: "14px",
        borderColor: selected
          ? "color-mix(in srgb, var(--dashboard-accent) 34%, var(--dashboard-border) 66%)"
          : "var(--dashboard-border)",
        background: selected
          ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 72%, white 28%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 90%, white 10%) 100%)"
          : cardStyle().background,
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className="inline-flex items-center justify-center"
            style={{
              width: 34,
              height: 34,
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-accent)",
              flexShrink: 0,
            }}
          >
            <Box size={18} />
          </span>
          <div className="grid gap-1 min-w-0">
            <div
              className="type-body-strong"
              style={{
                color: "var(--dashboard-text)",
                fontSize: 18,
                lineHeight: 1.15,
              }}
            >
              {image.name}
            </div>
            <div
              className="type-body-sm"
              style={{
                color: "var(--dashboard-muted)",
                fontSize: 13,
                overflowWrap: "anywhere",
              }}
            >
              {image.repository}:{image.tag}
            </div>
          </div>
        </div>
        {selected ? (
          <span
            className="inline-flex items-center justify-center"
            style={{
              width: 24,
              height: 24,
              borderRadius: borderRadius.circle,
              background: "var(--dashboard-accent)",
              color: "#fff7ed",
              flexShrink: 0,
            }}
          >
            <Check size={14} />
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <MetaChip>{image.environment}</MetaChip>
        <MetaChip>{image.distro}</MetaChip>
        <MetaChip>{image.architecture}</MetaChip>
        <MetaChip>
          {hasScan ? `${image.vulnerabilityCount} vulns` : "Not scanned"}
        </MetaChip>
      </div>

      <div
        className="flex items-center justify-between gap-3 type-body-sm"
        style={{
          color: "var(--dashboard-muted-strong)",
          borderTop: "1px solid var(--dashboard-border-soft)",
          paddingTop: 10,
        }}
      >
        <span>{image.sizeLabel}</span>
        <span>
          {image.lastScannedAtIso
            ? `Scanned ${formatDateTime(image.lastScannedAtIso)}`
            : image.updatedLabel}
        </span>
      </div>
    </button>
  );
}

function SummaryMetric({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div
      className="grid gap-2"
      style={{
        padding: "14px 16px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
      }}
    >
      <span
        className="type-caption uppercase"
        style={{
          color: "var(--dashboard-muted)",
          letterSpacing: "0.08em",
        }}
      >
        {label}
      </span>
      <span
        className="type-body-strong"
        style={{
          color: "var(--dashboard-text)",
          fontSize: 16,
        }}
      >
        {value}
      </span>
    </div>
  );
}

function ScanHistoryCard({
  scan,
  onOpen,
  onRescan,
}: {
  scan: ImageScannerScanApiResult;
  onOpen: () => void;
  onRescan: () => void;
}) {
  const status = scan.status.toUpperCase();
  const completed = status === "COMPLETED";
  const failed = status === "FAILED";
  const statusColor = completed
    ? "#2d8a49"
    : failed
      ? "#dc4b24"
      : "var(--dashboard-accent)";

  return (
    <div
      className="grid gap-4"
      style={{
        ...cardStyle(),
        padding: "16px",
      }}
    >
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="grid gap-1 min-w-0">
          <span
            className="type-body-strong"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 18,
              lineHeight: 1.2,
            }}
          >
            {scan.imageName}:{scan.imageTag}
          </span>
          <span
            className="type-body-sm"
            style={{
              color: "var(--dashboard-muted)",
              overflowWrap: "anywhere",
            }}
          >
            {scan.fullReference}
          </span>
        </div>
        <span
          className="type-caption uppercase"
          style={{
            minHeight: 26,
            padding: "5px 9px",
            borderRadius: borderRadius.md,
            border: `1px solid color-mix(in srgb, ${statusColor} 26%, var(--dashboard-border) 74%)`,
            background: `color-mix(in srgb, ${statusColor} 10%, transparent)`,
            color: statusColor,
            letterSpacing: "0.08em",
          }}
        >
          {status}
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <MetaChip>{scan.sourceKind}</MetaChip>
        <MetaChip>{scan.registryLabel}</MetaChip>
        <MetaChip>{scan.vulnerabilities.length} vulns</MetaChip>
        <MetaChip>{formatDateTime(scan.scannedAtIso)}</MetaChip>
      </div>

      {scan.statusMessage ? (
        <div
          className="type-body-sm"
          style={{
            color: "var(--dashboard-muted-strong)",
          }}
        >
          {scan.statusMessage}
        </div>
      ) : null}

      <div className="flex items-center gap-3 flex-wrap">
        <button type="button" onClick={onOpen} style={actionButtonStyle(false)}>
          View
        </button>
        {completed ? (
          <a
            href={`/api/image-scanner/scans/${encodeURIComponent(scan.id)}/report`}
            download={`trivy-report-${scan.id}.json`}
            style={actionButtonStyle(false)}
          >
            <Download size={16} />
            JSON report
          </a>
        ) : null}
        <button
          type="button"
          onClick={onRescan}
          style={actionButtonStyle(true)}
        >
          <RefreshCcw size={16} />
          Rescan
        </button>
      </div>
    </div>
  );
}

export function ImageScannerPageContent() {
  const [state, setState] = useState<ImageScannerWorkspaceState>(
    createDefaultImageScannerState(),
  );
  const [activePrimaryTab, setActivePrimaryTab] =
    useState<ImageScannerPrimaryTab>("scan");
  const [isHydrated, setIsHydrated] = useState(false);
  const [harborQuery, setHarborQuery] = useState("");
  const [harborFilter, setHarborFilter] =
    useState<ImageScannerHarborFilter>("all");
  const [showHarborFilterMenu, setShowHarborFilterMenu] = useState(false);
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});
  const [resultFilter, setResultFilter] = useState<VulnerabilityFilter>("all");
  const [deployNotice, setDeployNotice] = useState<string | null>(null);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [harborRegistryImages, setHarborRegistryImages] = useState<
    HarborImageRecord[]
  >([]);
  const [harborImagesLoading, setHarborImagesLoading] = useState(false);
  const [harborImagesError, setHarborImagesError] = useState<string | null>(
    null,
  );
  const [scanHistory, setScanHistory] = useState<ImageScannerScanApiResult[]>(
    [],
  );
  const [scanHistoryLoading, setScanHistoryLoading] = useState(false);
  const [scanHistoryError, setScanHistoryError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [pendingScanResult, setPendingScanResult] =
    useState<ImageScannerScanApiResult | null>(null);
  const harborFilterMenuRef = useRef<HTMLDivElement | null>(null);
  const pendingScanResultRef = useRef<ImageScannerScanApiResult | null>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setState(readImageScannerState());
      setIsHydrated(true);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    writeImageScannerState(state);
  }, [isHydrated, state]);

  useEffect(() => {
    pendingScanResultRef.current = pendingScanResult;
  }, [pendingScanResult]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    let active = true;
    const timeoutId = window.setTimeout(() => {
      setHarborImagesLoading(true);
      setHarborImagesError(null);

      loadImageScannerImages()
        .then((result) => {
          if (!active) {
            return;
          }

          if (!result.ok || !result.data) {
            setHarborImagesError(
              result.message || "Could not load deployed images.",
            );
            setHarborRegistryImages([]);
            return;
          }

          setHarborRegistryImages(result.data);
          setState((current) => {
            if (
              current.selectedHarborImageId &&
              result.data?.some(
                (image) => image.id === current.selectedHarborImageId,
              )
            ) {
              return current;
            }

            return {
              ...current,
              selectedHarborImageId: result.data?.[0]?.id ?? null,
            };
          });
        })
        .catch((error) => {
          if (!active) {
            return;
          }

          console.error(
            "[image-scanner] failed to load deployed images",
            error,
          );
          setHarborImagesError("Could not load deployed images for scanning.");
          setHarborRegistryImages([]);
        })
        .finally(() => {
          if (active) {
            setHarborImagesLoading(false);
          }
        });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [isHydrated]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    let active = true;

    const timeoutId = window.setTimeout(() => {
      if (!active) return;
      setScanHistoryLoading(true);
      setScanHistoryError(null);
    }, 0);

    loadImageScannerScanHistory()
      .then((result) => {
        if (!active) {
          return;
        }

        if (!result.ok || !result.data) {
          setScanHistoryError(result.message || "Could not load scan history.");
          setScanHistory([]);
          return;
        }

        setScanHistory(result.data);
      })
      .catch((error) => {
        if (!active) {
          return;
        }

        console.error("[image-scanner] failed to load scan history", error);
        setScanHistoryError("Could not load image scan history.");
        setScanHistory([]);
      })
      .finally(() => {
        if (active) {
          setScanHistoryLoading(false);
        }
      });

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [isHydrated]);

  useEffect(() => {
    if (!showHarborFilterMenu) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (!(event.target instanceof Node)) {
        return;
      }

      if (!harborFilterMenuRef.current?.contains(event.target)) {
        setShowHarborFilterMenu(false);
      }
    }

    window.addEventListener("mousedown", handlePointerDown);
    return () => window.removeEventListener("mousedown", handlePointerDown);
  }, [showHarborFilterMenu]);

  useEffect(() => {
    if (state.stage !== "scanning") {
      return;
    }

    const totalLogs = imageScannerScanLogs.length;
    const interval = window.setInterval(() => {
      setState((current) => {
        if (current.stage !== "scanning") {
          return current;
        }

        const nextLogCount = Math.min(current.completedLogCount + 1, totalLogs);
        const nextProgress = Math.min(
          100,
          Math.round((nextLogCount / totalLogs) * 100),
        );

        if (nextLogCount >= totalLogs) {
          const result = pendingScanResultRef.current;
          if (!result) {
            return {
              ...current,
              completedLogCount: Math.max(totalLogs - 1, 0),
              scanProgress: 95,
            };
          }

          return {
            ...current,
            stage: "results",
            completedLogCount: totalLogs,
            scanProgress: 100,
            result,
            deployDraft: deriveDeployDraftFromResult(
              result,
              current.deployDraft.envVars,
            ),
            deployedAtIso: null,
          };
        }

        return {
          ...current,
          completedLogCount: nextLogCount,
          scanProgress: nextProgress,
        };
      });
    }, 720);

    return () => window.clearInterval(interval);
  }, [state.stage]);

  useEffect(() => {
    if (
      (state.stage === "results" || state.stage === "deploy") &&
      !state.result
    ) {
      const timeoutId = window.setTimeout(() => {
        setState((current) => ({
          ...current,
          stage: "source",
        }));
      }, 0);

      return () => {
        window.clearTimeout(timeoutId);
      };
    }

    return undefined;
  }, [state.result, state.stage]);

  const selectedHarborImage = useMemo(
    () =>
      harborRegistryImages.find(
        (image) => image.id === state.selectedHarborImageId,
      ) ?? null,
    [harborRegistryImages, state.selectedHarborImageId],
  );

  const harborScanCounts = useMemo(() => {
    const scanned = harborRegistryImages.filter(
      (image) => image.lastScannedAtIso,
    ).length;
    return {
      total: harborRegistryImages.length,
      scanned,
      unscanned: harborRegistryImages.length - scanned,
    };
  }, [harborRegistryImages]);

  const scanHistoryCounts = useMemo(
    () => ({
      completed: scanHistory.filter(
        (scan) => scan.status.toUpperCase() === "COMPLETED",
      ).length,
      failed: scanHistory.filter(
        (scan) => scan.status.toUpperCase() === "FAILED",
      ).length,
      running: scanHistory.filter(
        (scan) => !["COMPLETED", "FAILED"].includes(scan.status.toUpperCase()),
      ).length,
    }),
    [scanHistory],
  );

  const harborImages = useMemo(() => {
    return harborRegistryImages.filter((image) => {
      const query = harborQuery.trim().toLowerCase();
      const matchesQuery =
        query.length === 0 ||
        image.name.toLowerCase().includes(query) ||
        image.tag.toLowerCase().includes(query) ||
        image.repository.toLowerCase().includes(query);

      if (!matchesQuery) {
        return false;
      }

      switch (harborFilter) {
        case "production":
          return image.environment === "production";
        case "staging":
          return image.environment === "staging";
        case "alpine":
          return image.distro.toLowerCase().includes("alpine");
        case "never-scanned":
          return image.lastScannedAtIso == null;
        case "all":
        default:
          return true;
      }
    });
  }, [harborFilter, harborQuery, harborRegistryImages]);

  const result = state.result;
  const vulnerabilityCounts = useMemo(() => {
    if (!result) {
      return null;
    }

    return {
      critical: summarizeSeverityCount(result.vulnerabilities, "critical"),
      high: summarizeSeverityCount(result.vulnerabilities, "high"),
      medium: summarizeSeverityCount(result.vulnerabilities, "medium"),
      low: summarizeSeverityCount(result.vulnerabilities, "low"),
      total: result.vulnerabilities.length,
      fixCoverage: getFixCoveragePercent(result),
      fixableCount: result.vulnerabilities.filter((entry) => entry.fixable)
        .length,
    };
  }, [result]);

  const filteredVulnerabilities = useMemo(() => {
    if (!result) {
      return [];
    }

    return result.vulnerabilities.filter((entry) => {
      if (resultFilter === "all") {
        return true;
      }

      if (resultFilter === "fixable") {
        return entry.fixable;
      }

      return entry.severity === resultFilter;
    });
  }, [result, resultFilter]);

  const selectedSourceActionLabel =
    state.activeSource === "harbor"
      ? "Start scan"
      : state.activeSource === "external"
        ? "Pull & Scan"
        : "Build & Scan";

  function patchState(
    updater:
      | Partial<ImageScannerWorkspaceState>
      | ((current: ImageScannerWorkspaceState) => ImageScannerWorkspaceState),
  ) {
    setState((current) =>
      typeof updater === "function"
        ? updater(current)
        : { ...current, ...updater },
    );
  }

  function clearError(key: string) {
    setValidationErrors((current) => {
      if (!(key in current)) {
        return current;
      }

      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function validateSource() {
    const nextErrors: Record<string, string> = {};

    if (state.activeSource === "harbor") {
      if (!state.selectedHarborImageId) {
        nextErrors.selectedHarborImageId = "Choose a Harbor image first.";
      }
    }

    if (state.activeSource === "external") {
      if (!state.externalDraft.registryUrl.trim()) {
        nextErrors.registryUrl = "Registry URL is required.";
      }
      if (!state.externalDraft.imageName.trim()) {
        nextErrors.imageName = "Image name is required.";
      }
      if (!state.externalDraft.imageTag.trim()) {
        nextErrors.imageTag = "Image tag is required.";
      }
      if (state.externalDraft.privateRegistry) {
        if (!state.externalDraft.username.trim()) {
          nextErrors.externalUsername = "Username is required.";
        }
        if (!state.externalDraft.password.trim()) {
          nextErrors.externalPassword = "Password is required.";
        }
      }
    }

    if (state.activeSource === "git") {
      if (!state.gitDraft.repositoryUrl.trim()) {
        nextErrors.repositoryUrl = "Repository URL is required.";
      }
      if (!state.gitDraft.branchOrTag.trim()) {
        nextErrors.branchOrTag = "Branch or tag is required.";
      }
      if (!state.gitDraft.dockerfilePath.trim()) {
        nextErrors.dockerfilePath = "Dockerfile path is required.";
      }
      if (!state.gitDraft.buildContext.trim()) {
        nextErrors.buildContext = "Build context is required.";
      }
      if (!state.gitDraft.targetImageName.trim()) {
        nextErrors.targetImageName = "Target image name is required.";
      }
      if (!state.gitDraft.imageTag.trim()) {
        nextErrors.gitImageTag = "Image tag is required.";
      }
      if (state.gitDraft.privateRepository) {
        if (!state.gitDraft.username.trim()) {
          nextErrors.gitUsername = "Username is required.";
        }
        if (!state.gitDraft.password.trim()) {
          nextErrors.gitPassword = "Password is required.";
        }
      }
    }

    setValidationErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function refreshHarborImages() {
    const result = await loadImageScannerImages();
    if (result.ok && result.data) {
      setHarborRegistryImages(result.data);
    }
  }

  async function refreshScanHistory() {
    setScanHistoryLoading(true);
    setScanHistoryError(null);
    try {
      const result = await loadImageScannerScanHistory();
      if (!result.ok || !result.data) {
        setScanHistoryError(result.message || "Could not load scan history.");
        return;
      }
      setScanHistory(result.data);
    } catch (error) {
      console.error("[image-scanner] failed to refresh scan history", error);
      setScanHistoryError("Could not refresh image scan history.");
    } finally {
      setScanHistoryLoading(false);
    }
  }

  function showCompletedScanResult(resultData: ImageScannerScanApiResult) {
    const totalLogs = imageScannerScanLogs.length;
    setPendingScanResult(null);
    pendingScanResultRef.current = null;
    setScanNotice(resultData.statusMessage || null);
    void refreshScanHistory();
    void refreshHarborImages();
    patchState((current) => ({
      ...current,
      stage: "results",
      scanProgress: 100,
      completedLogCount: totalLogs,
      result: resultData,
      deployDraft: deriveDeployDraftFromResult(
        resultData,
        current.deployDraft.envVars,
      ),
      deployedAtIso: null,
    }));
  }

  async function startScan(forceRescan = false) {
    if (!validateSource()) {
      return;
    }

    setDeployNotice(null);
    setScanNotice(null);
    setResultFilter("all");
    setScanError(null);
    setPendingScanResult(null);
    pendingScanResultRef.current = null;

    const scanRequest = buildScanRequestFromSource({
      activeSource: state.activeSource,
      selectedHarborImageId: state.selectedHarborImageId,
      externalDraft: state.externalDraft,
      gitDraft: state.gitDraft,
      forceRescan,
    });

    if (!scanRequest) {
      setScanError("Choose an image source before starting the scan.");
      return;
    }

    patchState((current) => ({
      ...current,
      stage: "scanning",
      scanProgress: 0,
      completedLogCount: 0,
      result: null,
      deployedAtIso: null,
    }));

    const scanResult = await createImageScannerScan(scanRequest);
    if (!scanResult.ok || !scanResult.data) {
      setScanError(scanResult.message || "Could not start this image scan.");
      patchState((current) => ({
        ...current,
        stage: "source",
        scanProgress: 0,
        completedLogCount: 0,
      }));
      return;
    }

    if (scanResult.data.status.toUpperCase() === "COMPLETED") {
      showCompletedScanResult(scanResult.data);
      return;
    }

    void waitForJenkinsScan(scanResult.data);
  }

  async function waitForJenkinsScan(initialResult: ImageScannerScanApiResult) {
    try {
      if (initialResult.status.toUpperCase() === "COMPLETED") {
        showCompletedScanResult(initialResult);
        return;
      }

      for (let attempt = 0; attempt < IMAGE_SCAN_MAX_POLLS; attempt += 1) {
        await new Promise((resolve) =>
          window.setTimeout(resolve, IMAGE_SCAN_POLL_INTERVAL_MS),
        );
        const result = await getImageScannerScan(initialResult.id);
        if (!result.ok || !result.data) {
          setScanError(result.message || "Could not load this image scan.");
          patchState((current) => ({
            ...current,
            stage: "source",
            scanProgress: 0,
            completedLogCount: 0,
          }));
          return;
        }

        const status = result.data.status.toUpperCase();
        if (status === "FAILED") {
          setScanError(
            result.data.statusMessage || "The Jenkins image scan failed.",
          );
          patchState((current) => ({
            ...current,
            stage: "source",
            scanProgress: 0,
            completedLogCount: 0,
          }));
          return;
        }

        if (status === "COMPLETED") {
          showCompletedScanResult(result.data);
          return;
        }
      }

      setScanError(
        "The Jenkins image scan is still running. Try opening this scan again in a moment.",
      );
      patchState((current) => ({
        ...current,
        stage: "source",
        scanProgress: 0,
        completedLogCount: 0,
      }));
    } catch (error) {
      console.error("[image-scanner] scan polling failed", error);
      setScanError("Could not keep tracking scan status. Please retry.");
      patchState((current) => ({
        ...current,
        stage: "source",
        scanProgress: 0,
        completedLogCount: 0,
      }));
    }
  }

  function resetToSource(nextSource?: ImageScannerSourceKind) {
    setPendingScanResult(null);
    pendingScanResultRef.current = null;
    patchState((current) => ({
      ...current,
      stage: "source",
      activeSource: nextSource ?? current.activeSource,
      scanProgress: 0,
      completedLogCount: 0,
      result: null,
      deployedAtIso: null,
    }));
    setDeployNotice(null);
    setScanNotice(null);
    setScanError(null);
    setResultFilter("all");
  }

  function handleDeploy() {
    if (!result) {
      return;
    }

    patchState((current) => ({
      ...current,
      deployedAtIso: new Date().toISOString(),
    }));
    setDeployNotice(
      `Deployment request prepared for ${state.deployDraft.deploymentName} in namespace ${state.deployDraft.namespace}.`,
    );
  }

  function updateExternalDraft(
    key: keyof ExternalRegistryDraft,
    value: string | boolean,
  ) {
    clearError(
      key === "username"
        ? "externalUsername"
        : key === "password"
          ? "externalPassword"
          : key,
    );
    patchState((current) => ({
      ...current,
      externalDraft: {
        ...current.externalDraft,
        [key]: value,
      },
    }));
  }

  function updateGitDraft(
    key: keyof GitRepositoryDraft,
    value: string | boolean,
  ) {
    clearError(
      key === "username"
        ? "gitUsername"
        : key === "password"
          ? "gitPassword"
          : key === "imageTag"
            ? "gitImageTag"
            : key,
    );
    patchState((current) => ({
      ...current,
      gitDraft: {
        ...current.gitDraft,
        [key]: value,
      },
    }));
  }

  function updateDeployDraft(
    key: keyof ImageScannerDeployDraft,
    value: string | number | ImageScannerEnvironmentVariable[],
  ) {
    patchState((current) => ({
      ...current,
      deployDraft: {
        ...current.deployDraft,
        [key]: value,
      },
    }));
  }

  const externalPreview = buildExternalImageReference(state.externalDraft);
  const gitPreview = buildGitImageReference(state.gitDraft);

  const pageStepLabel =
    state.stage === "source"
      ? "Image Scanner"
      : state.stage === "scanning"
        ? "Scanning"
        : state.stage === "results"
          ? "Results"
          : "Deployment Config";

  return (
    <section
      className="grid gap-6 w-full max-w-280 mx-auto"
      style={{
        paddingBottom: 18,
      }}
    >
      <div className="grid gap-4">
        <div
          className="type-body-strong"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          Security <span style={{ color: "var(--dashboard-muted)" }}>/</span>{" "}
          Image Scanner{" "}
          {state.stage !== "source" ? (
            <>
              <span style={{ color: "var(--dashboard-muted)" }}>/</span>{" "}
              <span style={{ color: "var(--dashboard-accent)" }}>
                {pageStepLabel}
              </span>
            </>
          ) : null}
        </div>
        <Stepper stage={state.stage} />
      </div>

      {state.stage === "source" ? (
        <div className="grid gap-7">
          <div className="grid gap-1.5">
            <h2 className="type-title m-0" style={pageHeadingStyle()}>
              Select source to scan
            </h2>
            <p
              className="type-body m-0"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              Choose from Harbor registry, build from Git, or pull from external
              registry.
            </p>
          </div>

          <div
            className="inline-flex items-center gap-2 flex-wrap"
            style={{
              padding: 4,
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              width: "fit-content",
            }}
          >
            {primaryTabOptions.map((option) => {
              const Icon = option.icon;
              const active = activePrimaryTab === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setActivePrimaryTab(option.id)}
                  className="inline-flex items-center gap-2 cursor-pointer"
                  style={{
                    minHeight: 36,
                    padding: "0 12px",
                    borderRadius: borderRadius.md,
                    border: "none",
                    background: active
                      ? "var(--dashboard-accent-soft)"
                      : "transparent",
                    color: active
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-muted-strong)",
                    fontSize: 13,
                    fontWeight: fontWeights.semibold,
                  }}
                >
                  <Icon size={16} />
                  {option.label}
                </button>
              );
            })}
          </div>

          {activePrimaryTab === "scan" ? (
            <div className="grid gap-5">
              <div
                className="flex items-end gap-7 flex-wrap"
                style={{
                  borderBottom: "1px solid var(--dashboard-border)",
                }}
              >
                {sourceOptions.map((option) => {
                  const Icon = option.icon;
                  const active = state.activeSource === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        patchState({ activeSource: option.id });
                        setValidationErrors({});
                        setScanError(null);
                      }}
                      className="inline-flex items-center gap-2 cursor-pointer"
                      style={{
                        minHeight: 44,
                        padding: "0 6px 12px",
                        border: "none",
                        borderBottom: active
                          ? "2px solid var(--dashboard-accent)"
                          : "2px solid transparent",
                        background: "transparent",
                        color: active
                          ? "var(--dashboard-accent)"
                          : "var(--dashboard-text)",
                        fontSize: 16,
                        fontWeight: fontWeights.medium,
                      }}
                    >
                      <Icon size={18} />
                      {option.label}
                    </button>
                  );
                })}
              </div>

              {scanError ? (
                <div
                  className="type-body-sm"
                  style={{
                    color: "#dc4b24",
                  }}
                >
                  {scanError}
                </div>
              ) : null}

              {state.activeSource === "harbor" ? (
                <div className="grid gap-5">
                  <div
                    className="grid gap-4"
                    style={{
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
                    }}
                  >
                    <SummaryMetric
                      label="Registry images"
                      value={harborScanCounts.total}
                    />
                    <SummaryMetric
                      label="Already scanned"
                      value={harborScanCounts.scanned}
                    />
                    <SummaryMetric
                      label="Not scanned yet"
                      value={harborScanCounts.unscanned}
                    />
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="relative min-w-70 flex-1">
                      <input
                        value={harborQuery}
                        onChange={(event) => setHarborQuery(event.target.value)}
                        placeholder="Search images, tags, digests..."
                        style={inputStyle()}
                      />
                    </div>
                    <button type="button" style={actionButtonStyle(true)}>
                      <Search size={16} />
                      Search
                    </button>
                    <div className="relative" ref={harborFilterMenuRef}>
                      <button
                        type="button"
                        onClick={() => setShowHarborFilterMenu((open) => !open)}
                        style={actionButtonStyle(true)}
                      >
                        <Filter size={16} />
                        Filter
                      </button>
                      {showHarborFilterMenu ? (
                        <div
                          className="absolute right-0 z-30 grid gap-2"
                          style={{
                            top: "calc(100% + 8px)",
                            width: 220,
                            padding: 12,
                            borderRadius: borderRadius.lg,
                            border: "1px solid var(--dashboard-border)",
                            background: "var(--dashboard-panel)",
                            boxShadow:
                              "0 18px 28px color-mix(in srgb, var(--dashboard-shadow) 28%, transparent)",
                          }}
                        >
                          {(
                            Object.keys(
                              harborFilterLabels,
                            ) as Array<ImageScannerHarborFilter>
                          ).map((filterKey) => (
                            <button
                              key={filterKey}
                              type="button"
                              onClick={() => {
                                setHarborFilter(filterKey);
                                setShowHarborFilterMenu(false);
                              }}
                              className="text-left cursor-pointer"
                              style={{
                                minHeight: 40,
                                padding: "0 12px",
                                borderRadius: borderRadius.lg,
                                border: "1px solid var(--dashboard-border)",
                                background:
                                  harborFilter === filterKey
                                    ? "var(--dashboard-accent-soft)"
                                    : "var(--dashboard-panel)",
                                color:
                                  harborFilter === filterKey
                                    ? "var(--dashboard-accent)"
                                    : "var(--dashboard-text)",
                              }}
                            >
                              {harborFilterLabels[filterKey]}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {(
                      Object.keys(
                        harborFilterLabels,
                      ) as Array<ImageScannerHarborFilter>
                    ).map((filterKey) => (
                      <button
                        key={filterKey}
                        type="button"
                        onClick={() => setHarborFilter(filterKey)}
                        style={{
                          minHeight: 32,
                          padding: "0 12px",
                          borderRadius: borderRadius.md,
                          border: `1px solid ${
                            harborFilter === filterKey
                              ? "color-mix(in srgb, var(--dashboard-accent) 34%, var(--dashboard-border) 66%)"
                              : "var(--dashboard-border)"
                          }`,
                          background:
                            harborFilter === filterKey
                              ? "var(--dashboard-accent-soft)"
                              : "var(--dashboard-panel)",
                          color:
                            harborFilter === filterKey
                              ? "var(--dashboard-accent)"
                              : "var(--dashboard-muted-strong)",
                          cursor: "pointer",
                          fontSize: 13,
                        }}
                      >
                        {harborFilterLabels[filterKey]}
                      </button>
                    ))}
                  </div>

                  {validationErrors.selectedHarborImageId ? (
                    <div
                      className="type-body-sm"
                      style={{
                        color: "#dc4b24",
                      }}
                    >
                      {validationErrors.selectedHarborImageId}
                    </div>
                  ) : null}

                  {harborImagesError ? (
                    <div
                      className="type-body-sm"
                      style={{
                        ...cardStyle(),
                        padding: "12px 14px",
                        color: "#dc4b24",
                      }}
                    >
                      {harborImagesError}
                    </div>
                  ) : null}

                  {harborImagesLoading ? (
                    <div
                      className="type-body-sm"
                      style={{
                        ...cardStyle(),
                        padding: "14px 16px",
                        color: "var(--dashboard-muted-strong)",
                      }}
                    >
                      Loading deployed images...
                    </div>
                  ) : null}

                  <div
                    className="grid gap-5"
                    style={{
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(min(100%, 290px), 1fr))",
                    }}
                  >
                    {harborImages.map((image) => (
                      <HarborImageCard
                        key={image.id}
                        image={image}
                        selected={state.selectedHarborImageId === image.id}
                        onSelect={() => {
                          clearError("selectedHarborImageId");
                          patchState({ selectedHarborImageId: image.id });
                        }}
                      />
                    ))}
                  </div>

                  {!harborImagesLoading && harborImages.length === 0 ? (
                    <div
                      className="type-body-sm"
                      style={{
                        ...cardStyle(),
                        padding: "16px 18px",
                        color: "var(--dashboard-muted-strong)",
                      }}
                    >
                      No deployed images are available for this account yet.
                    </div>
                  ) : null}

                  <div
                    className="flex items-center justify-between gap-4 flex-wrap"
                    style={{
                      ...cardStyle(),
                      padding: "12px 14px",
                    }}
                  >
                    <div className="grid gap-1">
                      <span
                        className="type-caption uppercase"
                        style={{
                          color: "var(--dashboard-muted)",
                          letterSpacing: "0.08em",
                        }}
                      >
                        Selected image
                      </span>
                      <span
                        className="type-body-strong"
                        style={{
                          color: "var(--dashboard-accent)",
                          fontSize: 20,
                        }}
                      >
                        {selectedHarborImage
                          ? `${selectedHarborImage.name}:${selectedHarborImage.tag}`
                          : "No image selected"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <button
                        type="button"
                        onClick={() =>
                          patchState({ selectedHarborImageId: null })
                        }
                        style={actionButtonStyle(false)}
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => void startScan()}
                        style={actionButtonStyle(true)}
                      >
                        {selectedSourceActionLabel}
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              {state.activeSource === "external" ? (
                <div
                  className="grid gap-5"
                  style={{
                    ...cardStyle(),
                    padding: "20px",
                  }}
                >
                  <Field
                    label="Registry URL"
                    required
                    hint="Examples: docker.io, gcr.io/my-project, ghcr.io, registry.example.com:5000"
                    error={validationErrors.registryUrl}
                  >
                    <input
                      value={state.externalDraft.registryUrl}
                      onChange={(event) =>
                        updateExternalDraft("registryUrl", event.target.value)
                      }
                      placeholder="docker.io, gcr.io, ghcr.io, or your private registry"
                      style={inputStyle()}
                    />
                  </Field>

                  <div
                    className="grid gap-5"
                    style={{
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
                    }}
                  >
                    <Field
                      label="Image Name"
                      required
                      error={validationErrors.imageName}
                    >
                      <input
                        value={state.externalDraft.imageName}
                        onChange={(event) =>
                          updateExternalDraft("imageName", event.target.value)
                        }
                        placeholder="nginx, mycompany/api-service"
                        style={inputStyle()}
                      />
                    </Field>
                    <Field
                      label="Image Tag"
                      required
                      error={validationErrors.imageTag}
                    >
                      <input
                        value={state.externalDraft.imageTag}
                        onChange={(event) =>
                          updateExternalDraft("imageTag", event.target.value)
                        }
                        placeholder="latest"
                        style={inputStyle()}
                      />
                    </Field>
                  </div>

                  <label
                    className="inline-flex items-center gap-3 cursor-pointer"
                    style={{
                      color: "var(--dashboard-muted-strong)",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={state.externalDraft.privateRegistry}
                      onChange={(event) =>
                        updateExternalDraft(
                          "privateRegistry",
                          event.target.checked,
                        )
                      }
                    />
                    <Lock size={16} />
                    Private registry (requires authentication)
                  </label>

                  {state.externalDraft.privateRegistry ? (
                    <div
                      className="grid gap-5"
                      style={{
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
                      }}
                    >
                      <Field
                        label="Registry Username"
                        required
                        error={validationErrors.externalUsername}
                      >
                        <input
                          value={state.externalDraft.username}
                          onChange={(event) =>
                            updateExternalDraft("username", event.target.value)
                          }
                          placeholder="registry user"
                          style={inputStyle()}
                        />
                      </Field>
                      <Field
                        label="Registry Password"
                        required
                        error={validationErrors.externalPassword}
                      >
                        <input
                          type="password"
                          value={state.externalDraft.password}
                          onChange={(event) =>
                            updateExternalDraft("password", event.target.value)
                          }
                          placeholder="••••••••"
                          style={inputStyle()}
                        />
                      </Field>
                    </div>
                  ) : null}

                  <div
                    className="grid gap-2"
                    style={{
                      padding: "16px 18px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel-soft)",
                    }}
                  >
                    <span
                      className="type-caption uppercase"
                      style={{
                        color: "var(--dashboard-muted)",
                        letterSpacing: "0.08em",
                      }}
                    >
                      Full image path
                    </span>
                    <span
                      className="type-body-strong"
                      style={{
                        color: externalPreview
                          ? "var(--dashboard-text)"
                          : "var(--dashboard-accent)",
                        fontSize: 18,
                      }}
                    >
                      {externalPreview ||
                        "Enter registry URL and image name to preview"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => void startScan()}
                      style={actionButtonStyle(true)}
                    >
                      {selectedSourceActionLabel}
                      <ArrowRight size={16} />
                    </button>
                    <span
                      className="type-body-sm"
                      style={{
                        color: "var(--dashboard-muted-strong)",
                      }}
                    >
                      This will pull the image from your registry and scan it.
                    </span>
                  </div>
                </div>
              ) : null}

              {state.activeSource === "git" ? (
                <div
                  className="grid gap-5"
                  style={{
                    ...cardStyle(),
                    padding: "20px",
                  }}
                >
                  <Field
                    label="Git Repository URL"
                    required
                    error={validationErrors.repositoryUrl}
                  >
                    <input
                      value={state.gitDraft.repositoryUrl}
                      onChange={(event) =>
                        updateGitDraft("repositoryUrl", event.target.value)
                      }
                      placeholder="https://github.com/username/repository.git"
                      style={inputStyle()}
                    />
                  </Field>

                  <div
                    className="grid gap-5"
                    style={{
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                    }}
                  >
                    <Field
                      label="Branch / Tag"
                      required
                      error={validationErrors.branchOrTag}
                    >
                      <input
                        value={state.gitDraft.branchOrTag}
                        onChange={(event) =>
                          updateGitDraft("branchOrTag", event.target.value)
                        }
                        placeholder="main"
                        style={inputStyle()}
                      />
                    </Field>
                    <Field
                      label="Dockerfile Path"
                      required
                      error={validationErrors.dockerfilePath}
                    >
                      <input
                        value={state.gitDraft.dockerfilePath}
                        onChange={(event) =>
                          updateGitDraft("dockerfilePath", event.target.value)
                        }
                        placeholder="Dockerfile"
                        style={inputStyle()}
                      />
                    </Field>
                    <Field
                      label="Build Context"
                      required
                      error={validationErrors.buildContext}
                    >
                      <input
                        value={state.gitDraft.buildContext}
                        onChange={(event) =>
                          updateGitDraft("buildContext", event.target.value)
                        }
                        placeholder="."
                        style={inputStyle()}
                      />
                    </Field>
                  </div>

                  <div
                    className="grid gap-5"
                    style={{
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
                    }}
                  >
                    <Field
                      label="Target Image Name"
                      required
                      error={validationErrors.targetImageName}
                    >
                      <input
                        value={state.gitDraft.targetImageName}
                        onChange={(event) =>
                          updateGitDraft("targetImageName", event.target.value)
                        }
                        placeholder="my-app"
                        style={inputStyle()}
                      />
                    </Field>
                    <Field
                      label="Image Tag"
                      required
                      error={validationErrors.gitImageTag}
                    >
                      <input
                        value={state.gitDraft.imageTag}
                        onChange={(event) =>
                          updateGitDraft("imageTag", event.target.value)
                        }
                        placeholder="latest"
                        style={inputStyle()}
                      />
                    </Field>
                  </div>

                  <label
                    className="inline-flex items-center gap-3 cursor-pointer"
                    style={{
                      color: "var(--dashboard-muted-strong)",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={state.gitDraft.privateRepository}
                      onChange={(event) =>
                        updateGitDraft(
                          "privateRepository",
                          event.target.checked,
                        )
                      }
                    />
                    <Lock size={16} />
                    Private repository (requires authentication)
                  </label>

                  {state.gitDraft.privateRepository ? (
                    <div
                      className="grid gap-5"
                      style={{
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
                      }}
                    >
                      <Field
                        label="Repository Username"
                        required
                        error={validationErrors.gitUsername}
                      >
                        <input
                          value={state.gitDraft.username}
                          onChange={(event) =>
                            updateGitDraft("username", event.target.value)
                          }
                          placeholder="git user"
                          style={inputStyle()}
                        />
                      </Field>
                      <Field
                        label="Repository Password / Token"
                        required
                        error={validationErrors.gitPassword}
                      >
                        <input
                          type="password"
                          value={state.gitDraft.password}
                          onChange={(event) =>
                            updateGitDraft("password", event.target.value)
                          }
                          placeholder="••••••••"
                          style={inputStyle()}
                        />
                      </Field>
                    </div>
                  ) : null}

                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => void startScan()}
                      style={actionButtonStyle(true)}
                    >
                      {selectedSourceActionLabel}
                      <ArrowRight size={16} />
                    </button>
                    <span
                      className="type-body-sm"
                      style={{
                        color: "var(--dashboard-muted-strong)",
                      }}
                    >
                      This will clone, build, and scan the resulting image.
                    </span>
                  </div>

                  <div
                    className="grid gap-2"
                    style={{
                      padding: "16px 18px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel-soft)",
                    }}
                  >
                    <span
                      className="type-caption uppercase"
                      style={{
                        color: "var(--dashboard-muted)",
                        letterSpacing: "0.08em",
                      }}
                    >
                      Planned image output
                    </span>
                    <span
                      className="type-body-strong"
                      style={{
                        color: gitPreview
                          ? "var(--dashboard-text)"
                          : "var(--dashboard-accent)",
                        fontSize: 18,
                      }}
                    >
                      {gitPreview ||
                        "Choose a target image name to preview build output"}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="grid gap-5">
              <div
                className="grid gap-4"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
                }}
              >
                <SummaryMetric
                  label="Completed"
                  value={scanHistoryCounts.completed}
                />
                <SummaryMetric
                  label="Running"
                  value={scanHistoryCounts.running}
                />
                <SummaryMetric
                  label="Failed"
                  value={scanHistoryCounts.failed}
                />
              </div>

              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div
                  className="type-body-sm"
                  style={{
                    color: "var(--dashboard-muted-strong)",
                  }}
                >
                  Latest 20 image scans from this account.
                </div>
                <button
                  type="button"
                  onClick={() => void refreshScanHistory()}
                  style={actionButtonStyle(false)}
                >
                  <RefreshCcw size={16} />
                  Refresh
                </button>
              </div>

              {scanHistoryError ? (
                <div
                  className="type-body-sm"
                  style={{
                    ...cardStyle(),
                    padding: "12px 14px",
                    color: "#dc4b24",
                  }}
                >
                  {scanHistoryError}
                </div>
              ) : null}

              {scanHistoryLoading ? (
                <div
                  className="type-body-sm"
                  style={{
                    ...cardStyle(),
                    padding: "14px 16px",
                    color: "var(--dashboard-muted-strong)",
                  }}
                >
                  Loading scan history...
                </div>
              ) : null}

              <div
                className="grid gap-4"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
                }}
              >
                {scanHistory.map((scan) => (
                  <ScanHistoryCard
                    key={scan.id}
                    scan={scan}
                    onOpen={() => {
                      if (scan.status.toUpperCase() !== "COMPLETED") {
                        setScanHistoryError(
                          scan.statusMessage ||
                            "This scan has not completed yet.",
                        );
                        return;
                      }
                      showCompletedScanResult(scan);
                    }}
                    onRescan={() => {
                      setActivePrimaryTab("scan");
                      resetToSource(scan.sourceKind);
                    }}
                  />
                ))}
              </div>

              {!scanHistoryLoading && scanHistory.length === 0 ? (
                <div
                  className="type-body-sm"
                  style={{
                    ...cardStyle(),
                    padding: "16px 18px",
                    color: "var(--dashboard-muted-strong)",
                  }}
                >
                  No image scans have been started yet.
                </div>
              ) : null}
            </div>
          )}
        </div>
      ) : null}

      {state.stage === "scanning" ? (
        <div
          className="grid place-items-center min-h-[64vh]"
          style={{
            padding: "18px 0 28px",
          }}
        >
          <div className="grid gap-7 justify-items-center max-w-160 text-center">
            <span
              className="inline-flex items-center justify-center"
              style={{
                width: 78,
                height: 78,
                borderRadius: borderRadius.circle,
                border:
                  "1px solid color-mix(in srgb, var(--dashboard-accent) 42%, transparent)",
                color: "var(--dashboard-accent)",
              }}
            >
              <LoaderCircle size={30} className="animate-spin" />
            </span>

            <div className="grid gap-3 justify-items-center">
              <h2 className="type-title m-0" style={pageHeadingStyle()}>
                Scanning for vulnerabilities...
              </h2>
              <div
                style={{
                  width: "min(520px, 84vw)",
                  height: 5,
                  borderRadius: borderRadius.pill,
                  background: "var(--dashboard-border-soft)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${state.scanProgress}%`,
                    height: "100%",
                    background:
                      "linear-gradient(90deg, var(--dashboard-accent), color-mix(in srgb, var(--dashboard-accent) 62%, #ffb06f 38%))",
                    transition: "width 500ms ease",
                  }}
                />
              </div>
              <span
                className="type-body-strong"
                style={{
                  color: "var(--dashboard-accent)",
                  fontSize: 22,
                }}
              >
                {state.scanProgress}%
              </span>
            </div>

            <div
              className="grid gap-3 w-full text-left"
              style={{
                ...cardStyle(),
                padding: "18px 18px 16px",
                maxWidth: 580,
              }}
            >
              {imageScannerScanLogs.map((logLine, index) => {
                const done = index < state.completedLogCount;
                return (
                  <div
                    key={logLine}
                    className="flex items-center gap-3"
                    style={{
                      color: done
                        ? "var(--dashboard-text)"
                        : "var(--dashboard-muted-strong)",
                    }}
                  >
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: borderRadius.circle,
                        border: `1px solid ${
                          done
                            ? "color-mix(in srgb, var(--dashboard-accent) 42%, transparent)"
                            : "var(--dashboard-border)"
                        }`,
                        background: done
                          ? "var(--dashboard-accent-soft)"
                          : "transparent",
                        color: done
                          ? "var(--dashboard-accent)"
                          : "var(--dashboard-muted)",
                        flexShrink: 0,
                      }}
                    >
                      {done ? <Check size={12} /> : null}
                    </span>
                    <span className="type-body-sm">{logLine}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {state.stage === "results" && result && vulnerabilityCounts ? (
        <div className="grid gap-6">
          <div
            className="flex items-center justify-between gap-4 flex-wrap"
            style={{
              ...cardStyle(),
              padding: "16px 18px",
            }}
          >
            <div className="flex items-start gap-4">
              <span
                className="inline-flex items-center justify-center"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: borderRadius.circle,
                  border: "1px solid rgba(220, 75, 36, 0.24)",
                  background: "rgba(220, 75, 36, 0.08)",
                  color: "var(--dashboard-accent)",
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={20} />
              </span>
              <div className="grid gap-1">
                <span className="type-body-strong" style={sectionTitleStyle()}>
                  Security vulnerabilities detected
                </span>
                <span
                  className="type-body"
                  style={{
                    color: "var(--dashboard-muted)",
                  }}
                >
                  Found {vulnerabilityCounts.critical} critical and{" "}
                  {vulnerabilityCounts.high} high severity issues. Review before
                  deploying.
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => resetToSource()}
                style={actionButtonStyle(false)}
              >
                <X size={16} />
                Skip deployment
              </button>
              <button
                type="button"
                onClick={() => patchState({ stage: "deploy" })}
                style={actionButtonStyle(true)}
              >
                <Rocket size={16} />
                Deploy image
              </button>
            </div>
          </div>

          {scanNotice ? (
            <div
              className="grid gap-1"
              style={{
                ...cardStyle(),
                padding: "14px 16px",
                border: "1px solid rgba(61, 158, 88, 0.24)",
                background: "rgba(61, 158, 88, 0.08)",
              }}
            >
              <span
                className="type-body-strong"
                style={{
                  color: "#2d8a49",
                }}
              >
                Scan status
              </span>
              <span
                className="type-body-sm"
                style={{
                  color: "var(--dashboard-muted-strong)",
                }}
              >
                {scanNotice}
              </span>
            </div>
          ) : null}

          <div
            className="grid gap-5"
            style={{
              ...cardStyle(),
              padding: "18px",
            }}
          >
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-start gap-4 min-w-0">
                <span
                  className="inline-flex items-center justify-center"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-accent)",
                    flexShrink: 0,
                  }}
                >
                  <Box size={20} />
                </span>
                <div className="grid gap-1.5 min-w-0">
                  <div
                    className="type-body-strong"
                    style={{
                      color: "var(--dashboard-text)",
                      fontSize: 22,
                    }}
                  >
                    {result.imageName}:{result.imageTag}
                  </div>
                  <div
                    className="type-body-sm"
                    style={{
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    {result.registryLabel} ·{" "}
                    {result.reusedResult
                      ? "Reused latest scan result"
                      : `Scanned ${formatDateTime(result.scannedAtIso)}`}{" "}
                    · {result.digest}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <MetaChip>{result.distro}</MetaChip>
                    <MetaChip>{result.architecture}</MetaChip>
                    <MetaChip>{result.sizeLabel}</MetaChip>
                    <MetaChip>{result.layerCount} layers</MetaChip>
                    <MetaChip>{result.environmentLabel}</MetaChip>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <a
                  href={`/api/image-scanner/scans/${encodeURIComponent(result.id)}/report`}
                  download={`trivy-report-${result.id}.json`}
                  style={actionButtonStyle(false)}
                >
                  <Download size={16} />
                  JSON report
                </a>
                <button
                  type="button"
                  onClick={() => void startScan(true)}
                  style={actionButtonStyle(false)}
                >
                  <RefreshCcw size={16} />
                  Rescan
                </button>
                <button
                  type="button"
                  onClick={() => resetToSource()}
                  style={actionButtonStyle(true)}
                >
                  Scan another
                </button>
              </div>
            </div>

            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
              }}
            >
              {(
                [
                  ["critical", vulnerabilityCounts.critical],
                  ["high", vulnerabilityCounts.high],
                  ["medium", vulnerabilityCounts.medium],
                  ["low", vulnerabilityCounts.low],
                  ["total", vulnerabilityCounts.total],
                ] as const
              ).map(([key, value]) => {
                const severity = key === "total" ? null : key;
                const tone = severity ? severityTone(severity) : null;
                return (
                  <div
                    key={key}
                    className="grid gap-1 justify-items-center"
                    style={{
                      padding: "18px 16px",
                      borderRadius: borderRadius.lg,
                      border: tone
                        ? `1px solid ${tone.border}`
                        : "1px solid var(--dashboard-border)",
                      background: tone
                        ? tone.background
                        : "color-mix(in srgb, var(--dashboard-panel-soft) 84%, white 16%)",
                    }}
                  >
                    <span
                      className="type-title"
                      style={{
                        color: tone?.text ?? "var(--dashboard-muted)",
                        fontSize: 34,
                        lineHeight: 1,
                        letterSpacing: "-0.04em",
                      }}
                    >
                      {value}
                    </span>
                    <span
                      className="type-caption uppercase"
                      style={{
                        color: tone?.text ?? "var(--dashboard-muted-strong)",
                        letterSpacing: "0.08em",
                      }}
                    >
                      {key}
                    </span>
                  </div>
                );
              })}
            </div>

            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 210px), 1fr))",
              }}
            >
              <SummaryMetric
                label="Scanner"
                value={`${result.scannerName} ${result.scannerVersion}`}
              />
              <SummaryMetric
                label="Duration"
                value={`${result.durationSeconds.toFixed(1)}s`}
              />
              <SummaryMetric
                label="Scanned at"
                value={formatDateTime(result.scannedAtIso)}
              />
              <div
                className="grid gap-3"
                style={{
                  padding: "16px 18px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                }}
              >
                <span
                  className="type-caption uppercase"
                  style={{
                    color: "var(--dashboard-muted)",
                    letterSpacing: "0.08em",
                  }}
                >
                  Fix coverage — {vulnerabilityCounts.fixableCount} of{" "}
                  {vulnerabilityCounts.total} fixable
                </span>
                <div className="grid gap-2">
                  <div
                    className="flex items-center justify-between type-body-sm"
                    style={{
                      color: "var(--dashboard-muted-strong)",
                    }}
                  >
                    <span>Fixable</span>
                    <span>{vulnerabilityCounts.fixCoverage}%</span>
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: 6,
                      borderRadius: borderRadius.pill,
                      background: "var(--dashboard-border-soft)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${vulnerabilityCounts.fixCoverage}%`,
                        height: "100%",
                        background:
                          "linear-gradient(90deg, var(--dashboard-accent), color-mix(in srgb, var(--dashboard-accent) 58%, #3d9e58 42%))",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span
                  className="type-caption uppercase"
                  style={{
                    color: "var(--dashboard-muted-strong)",
                    letterSpacing: "0.08em",
                  }}
                >
                  Vulnerabilities
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {vulnerabilityFilterOrder.map((filterKey) => (
                    <button
                      key={filterKey}
                      type="button"
                      onClick={() => setResultFilter(filterKey)}
                      style={{
                        minHeight: 30,
                        padding: "0 10px",
                        borderRadius: borderRadius.md,
                        border: `1px solid ${
                          resultFilter === filterKey
                            ? "color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)"
                            : "var(--dashboard-border)"
                        }`,
                        background:
                          resultFilter === filterKey
                            ? "var(--dashboard-accent-soft)"
                            : "var(--dashboard-panel)",
                        color:
                          resultFilter === filterKey
                            ? "var(--dashboard-accent)"
                            : "var(--dashboard-muted-strong)",
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      {filterKey === "all"
                        ? "All"
                        : filterKey === "fixable"
                          ? "Fixable only"
                          : severityLabels[filterKey]}
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  overflow: "hidden",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                }}
              >
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        background:
                          "color-mix(in srgb, var(--dashboard-panel-soft) 84%, white 16%)",
                        color: "var(--dashboard-muted-strong)",
                      }}
                    >
                      {[
                        "CVE ID",
                        "Package",
                        "Severity",
                        "Fixed In",
                        "CVSS Score",
                      ].map((heading) => (
                        <th
                          key={heading}
                          style={{
                            padding: "14px 16px",
                            textAlign: "left",
                            fontSize: 12,
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                            fontWeight: fontWeights.semibold,
                          }}
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVulnerabilities.map((entry) => {
                      const tone = severityTone(entry.severity);
                      return (
                        <tr
                          key={entry.id}
                          style={{
                            borderTop: "1px solid var(--dashboard-border-soft)",
                          }}
                        >
                          <td
                            style={{
                              padding: "16px",
                              color: "var(--dashboard-accent)",
                              fontWeight: fontWeights.semibold,
                              verticalAlign: "top",
                            }}
                          >
                            {entry.cveId}
                          </td>
                          <td
                            style={{
                              padding: "16px",
                              color: "var(--dashboard-text)",
                              verticalAlign: "top",
                            }}
                          >
                            <div className="grid gap-0.5">
                              <span>{entry.packageName}</span>
                              <span
                                className="type-body-sm"
                                style={{
                                  color: "var(--dashboard-muted)",
                                }}
                              >
                                {entry.packageVersion}
                              </span>
                            </div>
                          </td>
                          <td style={{ padding: "16px", verticalAlign: "top" }}>
                            <span
                              className="inline-flex items-center justify-center"
                              style={{
                                minHeight: 28,
                                padding: "0 10px",
                                borderRadius: borderRadius.md,
                                border: `1px solid ${tone.border}`,
                                background: tone.background,
                                color: tone.text,
                                fontSize: 12,
                                textTransform: "uppercase",
                                letterSpacing: "0.05em",
                              }}
                            >
                              {entry.severity}
                            </span>
                          </td>
                          <td
                            style={{
                              padding: "16px",
                              color: "var(--dashboard-muted-strong)",
                              verticalAlign: "top",
                            }}
                          >
                            {entry.fixedIn}
                          </td>
                          <td
                            style={{
                              padding: "16px",
                              color: tone.text,
                              verticalAlign: "top",
                            }}
                          >
                            <div className="flex items-center gap-3">
                              <span>{entry.cvssScore.toFixed(1)}</span>
                              <div
                                style={{
                                  width: 42,
                                  height: 4,
                                  borderRadius: borderRadius.pill,
                                  background: "var(--dashboard-border-soft)",
                                  overflow: "hidden",
                                }}
                              >
                                <div
                                  style={{
                                    width: `${Math.min(entry.cvssScore * 10, 100)}%`,
                                    height: "100%",
                                    background: tone.text,
                                  }}
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {state.stage === "deploy" && result && vulnerabilityCounts ? (
        <div className="grid gap-6">
          <div className="grid gap-1.5">
            <h2 className="type-title m-0" style={pageHeadingStyle()}>
              Configure deployment
            </h2>
            <p
              className="type-body m-0"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              Set up your deployment configuration for {result.imageName}:
              {result.imageTag}
            </p>
          </div>

          <div
            className="grid gap-6"
            style={{
              ...cardStyle(),
              padding: "18px",
            }}
          >
            <div className="grid gap-1">
              <span className="type-body-strong" style={sectionTitleStyle()}>
                Basic Configuration
              </span>
              <span
                className="type-body"
                style={{
                  color: "var(--dashboard-muted)",
                }}
              >
                Deployment name, namespace, and scaling.
              </span>
            </div>

            <div
              className="grid gap-5"
              style={{
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
              }}
            >
              <Field label="Deployment Name" required>
                <input
                  value={state.deployDraft.deploymentName}
                  onChange={(event) =>
                    updateDeployDraft("deploymentName", event.target.value)
                  }
                  placeholder="frontend"
                  style={inputStyle()}
                />
              </Field>
              <Field label="Namespace" required>
                <input
                  value={state.deployDraft.namespace}
                  onChange={(event) =>
                    updateDeployDraft("namespace", event.target.value)
                  }
                  placeholder="default"
                  style={inputStyle()}
                />
              </Field>
              <Field label="Replicas" required>
                <input
                  type="number"
                  min={1}
                  value={state.deployDraft.replicas}
                  onChange={(event) =>
                    updateDeployDraft(
                      "replicas",
                      Number(event.target.value) || 1,
                    )
                  }
                  placeholder="3"
                  style={inputStyle()}
                />
              </Field>
              <Field label="Container Port" required>
                <input
                  type="number"
                  min={1}
                  value={state.deployDraft.containerPort}
                  onChange={(event) =>
                    updateDeployDraft(
                      "containerPort",
                      Number(event.target.value) || result.containerPort,
                    )
                  }
                  placeholder="8080"
                  style={inputStyle()}
                />
              </Field>
            </div>
          </div>

          <div
            className="grid gap-6"
            style={{
              ...cardStyle(),
              padding: "18px",
            }}
          >
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="grid gap-1">
                <span className="type-body-strong" style={sectionTitleStyle()}>
                  Environment Variables
                </span>
                <span
                  className="type-body"
                  style={{
                    color: "var(--dashboard-muted)",
                  }}
                >
                  Optional environment configuration.
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateDeployDraft("envVars", [
                    ...state.deployDraft.envVars,
                    createImageScannerEnvVar(),
                  ])
                }
                style={actionButtonStyle(false)}
              >
                <Plus size={16} />
                Add variable
              </button>
            </div>

            {state.deployDraft.envVars.length === 0 ? (
              <div
                className="grid place-items-center"
                style={{
                  minHeight: 110,
                  borderRadius: borderRadius.lg,
                  border: "1px dashed var(--dashboard-border)",
                  color: "var(--dashboard-muted)",
                  background:
                    "color-mix(in srgb, var(--dashboard-panel-soft) 84%, white 16%)",
                }}
              >
                No environment variables configured
              </div>
            ) : (
              <div className="grid gap-3">
                {state.deployDraft.envVars.map((envVar) => (
                  <div
                    key={envVar.id}
                    className="grid gap-3 items-start"
                    style={{
                      gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) auto",
                    }}
                  >
                    <input
                      value={envVar.key}
                      onChange={(event) =>
                        updateDeployDraft(
                          "envVars",
                          state.deployDraft.envVars.map((entry) =>
                            entry.id === envVar.id
                              ? { ...entry, key: event.target.value }
                              : entry,
                          ),
                        )
                      }
                      placeholder="KEY"
                      style={inputStyle()}
                    />
                    <input
                      value={envVar.value}
                      onChange={(event) =>
                        updateDeployDraft(
                          "envVars",
                          state.deployDraft.envVars.map((entry) =>
                            entry.id === envVar.id
                              ? { ...entry, value: event.target.value }
                              : entry,
                          ),
                        )
                      }
                      placeholder="value"
                      style={inputStyle()}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateDeployDraft(
                          "envVars",
                          state.deployDraft.envVars.filter(
                            (entry) => entry.id !== envVar.id,
                          ),
                        )
                      }
                      style={{
                        ...actionButtonStyle(false),
                        padding: "0 14px",
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div
            className="grid gap-6"
            style={{
              ...cardStyle(),
              padding: "18px",
            }}
          >
            <span className="type-body-strong" style={sectionTitleStyle()}>
              Deployment Summary
            </span>

            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
              }}
            >
              <SummaryMetric
                label="Image"
                value={`${result.imageName}:${result.imageTag}`}
              />
              <SummaryMetric
                label="Namespace"
                value={state.deployDraft.namespace}
              />
              <SummaryMetric
                label="Replicas"
                value={state.deployDraft.replicas}
              />
              <SummaryMetric
                label="Port"
                value={state.deployDraft.containerPort}
              />
              <SummaryMetric
                label="Env Vars"
                value={state.deployDraft.envVars.length}
              />
              <SummaryMetric
                label="Deployment"
                value={state.deployDraft.deploymentName}
              />
            </div>

            <div
              className="grid gap-2"
              style={{
                padding: "16px 18px",
                borderRadius: borderRadius.lg,
                border: "1px solid rgba(220, 75, 36, 0.18)",
                background: "rgba(220, 75, 36, 0.05)",
                color: "var(--dashboard-text)",
              }}
            >
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} color="var(--dashboard-accent)" />
                <span
                  className="type-body-strong"
                  style={{
                    color: "var(--dashboard-accent)",
                  }}
                >
                  Security Notice
                </span>
              </div>
              <span
                className="type-body-sm"
                style={{
                  color: "var(--dashboard-muted-strong)",
                }}
              >
                This image contains {vulnerabilityCounts.critical} critical and{" "}
                {vulnerabilityCounts.high} high severity vulnerabilities.
                Proceed with caution.
              </span>
            </div>

            {deployNotice ? (
              <div
                className="grid gap-1"
                style={{
                  padding: "16px 18px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid rgba(61, 158, 88, 0.22)",
                  background: "rgba(61, 158, 88, 0.08)",
                }}
              >
                <span
                  className="type-body-strong"
                  style={{
                    color: "#2d8a49",
                  }}
                >
                  Deployment queued
                </span>
                <span
                  className="type-body-sm"
                  style={{
                    color: "var(--dashboard-muted-strong)",
                  }}
                >
                  {deployNotice}
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-4 flex-wrap">
            <button
              type="button"
              onClick={() => patchState({ stage: "results" })}
              style={actionButtonStyle(false)}
            >
              <ArrowLeft size={16} />
              Back to results
            </button>
            <button
              type="button"
              onClick={handleDeploy}
              style={actionButtonStyle(true)}
            >
              <Rocket size={16} />
              Deploy now
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
