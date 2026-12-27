"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Box,
  Check,
  ChevronRight,
  History,
  LoaderCircle,
  RefreshCcw,
  Search,
  Trash2,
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
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field, SettingsList, SettingsSection } from "@/components/ui/settings-section";
import { Skeleton } from "@/components/ui/skeleton";
import { StatStrip } from "@/components/ui/stat-strip";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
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
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

const sourceOptions: Array<{
  id: ImageScannerSourceKind;
  label: string;
}> = [
  { id: "harbor", label: "Harbor Registry" },
  { id: "external", label: "External Registry" },
  { id: "git", label: "Git Repository" },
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

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

const SEVERITY_TEXT: Record<ImageScannerSeverity, string> = {
  critical: "text-rose-700 dark:text-rose-300",
  high: "text-amber-700 dark:text-amber-300",
  medium: "text-content",
  low: "text-muted",
};

const FLOW_STEPS: Array<{ stage: ImageScannerStage; label: string }> = [
  { stage: "source", label: "Select source" },
  { stage: "scanning", label: "Build & Scan" },
  { stage: "results", label: "Results" },
  { stage: "deploy", label: "Deploy" },
];

/** Where you are in a running scan. The source page does not need it. */
function FlowSteps({ stage }: { stage: ImageScannerStage }) {
  const { t } = useDashboardI18n();
  const activeIndex = FLOW_STEPS.findIndex((step) => step.stage === stage);

  return (
    <ol className="m-0 flex list-none flex-wrap items-center gap-x-2 gap-y-1 p-0 text-[13px]">
      {FLOW_STEPS.map((step, index) => (
        <li
          key={step.stage}
          aria-current={index === activeIndex ? "step" : undefined}
          className={cn(
            "inline-flex items-center gap-2",
            index === activeIndex ? "font-semibold text-content" : "text-muted",
          )}
        >
          {index < activeIndex ? <Check size={13} aria-hidden="true" /> : null}
          {t(step.label)}
          {index < FLOW_STEPS.length - 1 ? (
            <ChevronRight size={13} aria-hidden="true" className="text-muted" />
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="m-0 rounded-xl bg-rose-500/10 px-4 py-2.5 text-[13px] text-rose-700 dark:text-rose-300"
    >
      {children}
    </p>
  );
}

function RowSkeletons({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="grid grid-cols-1 gap-5 p-5">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex items-center gap-4">
          <Skeleton className="size-5 rounded-full" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-3.5 w-44" />
            <Skeleton className="h-3 w-64" />
          </div>
          <Skeleton className="h-3.5 w-24" />
        </div>
      ))}
    </div>
  );
}

function HarborImageRow({
  image,
  selected,
  onSelect,
}: {
  image: HarborImageRecord;
  selected: boolean;
  onSelect: () => void;
}) {
  const { t } = useDashboardI18n();
  const hasScan = Boolean(image.lastScannedAtIso);

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "grid w-full cursor-pointer grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-4 border-0 border-b border-solid border-(--app-border) bg-transparent px-5 py-3.5 text-left transition-colors last:border-b-0 md:grid-cols-[20px_minmax(0,2fr)_minmax(0,1.1fr)_90px_150px]",
        selected ? "bg-(--app-surface-strong)" : "hover:bg-(--glass-tray-bg)",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-5 items-center justify-center rounded-full border",
          selected
            ? "border-transparent bg-(--primary-fill) text-white"
            : "border-(--app-border-strong) bg-(--glass-elevated-bg)",
        )}
      >
        {selected ? <Check size={12} /> : null}
      </span>
      <span className="grid min-w-0 grid-cols-1 gap-0.5">
        <span className="truncate text-[13.5px] font-medium text-content">{image.name}</span>
        <span className="truncate font-mono text-xs text-muted">
          {image.repository}:{image.tag}
        </span>
      </span>
      <span className="hidden truncate text-[13px] text-soft md:block">
        {t(harborFilterLabels[image.environment])} · {image.distro}
      </span>
      <span className="hidden text-[13px] tabular-nums text-soft md:block">{t(image.sizeLabel)}</span>
      <span className="text-right text-[13px] tabular-nums">
        {hasScan ? (
          <span className={image.vulnerabilityCount > 0 ? "text-amber-700 dark:text-amber-300" : "text-emerald-700 dark:text-emerald-300"}>
            {t("{0} vulns", [image.vulnerabilityCount])}
          </span>
        ) : (
          <span className="text-muted">{t("Not scanned")}</span>
        )}
      </span>
    </button>
  );
}

function ScanHistoryRow({
  scan,
  onOpen,
  onRescan,
}: {
  scan: ImageScannerScanApiResult;
  onOpen: () => void;
  onRescan: () => void;
}) {
  const { t } = useDashboardI18n();
  const status = scan.status.toUpperCase();
  const completed = status === "COMPLETED";
  const failed = status === "FAILED";

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-(--app-border) px-5 py-4 last:border-b-0">
      <div className="grid min-w-0 flex-[1_1_320px] gap-0.5">
        <span className="truncate text-[13.5px] font-medium text-content">
          {scan.imageName}:{scan.imageTag}
        </span>
        <span className="flex flex-wrap items-center gap-x-2 text-[13px] tabular-nums text-muted">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 font-medium",
              completed
                ? "text-emerald-700 dark:text-emerald-300"
                : failed
                  ? "text-rose-700 dark:text-rose-300"
                  : "text-sky-700 dark:text-sky-300",
            )}
          >
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {t(completed ? "Completed" : failed ? "Failed" : "Running")}
          </span>
          {completed ? <span>· {t("{0} vulns", [scan.vulnerabilities.length])}</span> : null}
          <span>· {t(scan.registryLabel)}</span>
          <span>· {formatDateTime(scan.scannedAtIso)}</span>
        </span>
        {scan.statusMessage ? (
          <span className="text-[13px] text-soft">{t(scan.statusMessage)}</span>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onRescan}
          className="a8s-btn-glass h-9 px-4 text-[13px]"
        >
          {t("Rescan")}
        </button>
        {completed ? (
          <>
            <a
              href={`/api/image-scanner/scans/${encodeURIComponent(scan.id)}/report`}
              download={`trivy-report-${scan.id}.json`}
              className="a8s-btn-glass h-9 px-4 text-[13px] no-underline"
            >
              {t("JSON report")}
            </a>
          </>
        ) : null}
        <button type="button" onClick={onOpen} className="a8s-btn-glass h-9 px-4 text-[13px]">
          {t("View")}
        </button>
      </div>
    </li>
  );
}

function CredentialToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-[13.5px] font-medium text-content">
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
      {label}
    </label>
  );
}

export function ImageScannerPageContent() {
  const { t } = useDashboardI18n();
  const [state, setState] = useState<ImageScannerWorkspaceState>(
    createDefaultImageScannerState(),
  );
  const [activePrimaryTab, setActivePrimaryTab] =
    useState<ImageScannerPrimaryTab>("scan");
  const [isHydrated, setIsHydrated] = useState(false);
  const [harborQuery, setHarborQuery] = useState("");
  const [harborFilter, setHarborFilter] =
    useState<ImageScannerHarborFilter>("all");
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});
  const [resultFilter, setResultFilter] = useState<VulnerabilityFilter>("all");
  const [resultSearch, setResultSearch] = useState("");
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

    const q = resultSearch.trim().toLowerCase();
    return result.vulnerabilities.filter((entry) => {
      if (resultFilter === "fixable" && !entry.fixable) {
        return false;
      }
      if (
        resultFilter !== "all" &&
        resultFilter !== "fixable" &&
        entry.severity !== resultFilter
      ) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        entry.cveId.toLowerCase().includes(q) ||
        entry.packageName.toLowerCase().includes(q) ||
        entry.packageVersion.toLowerCase().includes(q) ||
        entry.fixedIn.toLowerCase().includes(q) ||
        entry.severity.toLowerCase().includes(q)
      );
    });
  }, [result, resultFilter, resultSearch]);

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

  const { stage } = state;

  const scanButton = (
    <button
      type="button"
      onClick={() => void startScan()}
      className="a8s-btn-primary h-9 px-5 text-[13px]"
    >
      {t(selectedSourceActionLabel)}
    </button>
  );

  return (
    <section className="grid w-full grid-cols-1 gap-6">
      {stage === "source" ? (
        <>
          <PageHeader
            title={t("Image Scanner")}
            description={t("Check a container image for known vulnerabilities before you deploy it.")}
            actions={
              <SegmentedControl
                label={t("Image Scanner")}
                value={activePrimaryTab}
                onChange={setActivePrimaryTab}
                options={[
                  { value: "scan", label: t("Scan images") },
                  { value: "history", label: t("Scan history") },
                ]}
              />
            }
          />

          {activePrimaryTab === "scan" ? (
            <div className="grid grid-cols-1 gap-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="w-full sm:w-52">
                  <Select
                    value={state.activeSource}
                    onValueChange={(value) => {
                      patchState({ activeSource: value as ImageScannerSourceKind });
                      setValidationErrors({});
                      setScanError(null);
                    }}
                  >
                    <SelectTrigger aria-label={t("Select source")} className="w-full pl-4">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {sourceOptions.map((option) => (
                        <SelectItem key={option.id} value={option.id}>
                          {t(option.label)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {state.activeSource === "harbor" ? (
                  <>
                    <label className="relative min-w-0 flex-[1_1_220px]">
                      <span className="sr-only">{t("Search images, tags, digests...")}</span>
                      <Search
                        size={14}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                      />
                      <input
                        type="search"
                        value={harborQuery}
                        onChange={(event) => setHarborQuery(event.target.value)}
                        placeholder={t("Search images, tags, digests...")}
                        className="a8s-form-input pl-9"
                      />
                    </label>
                    <Select
                      value={harborFilter}
                      onValueChange={(value) => setHarborFilter(value as ImageScannerHarborFilter)}
                    >
                      <SelectTrigger aria-label={t("Filter")} className="min-w-40 pl-4">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(
                          Object.keys(harborFilterLabels) as Array<ImageScannerHarborFilter>
                        ).map((filterKey) => (
                          <SelectItem key={filterKey} value={filterKey}>
                            {filterKey === "all" ? t("All images") : t(harborFilterLabels[filterKey])}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </>
                ) : null}
              </div>

              {scanError ? <ErrorNote>{t(scanError)}</ErrorNote> : null}

              {state.activeSource === "harbor" ? (
                <>
                  {validationErrors.selectedHarborImageId ? (
                    <ErrorNote>{validationErrors.selectedHarborImageId}</ErrorNote>
                  ) : null}
                  {harborImagesError ? (
                    <EmptyState
                      framed
                      tone="danger"
                      icon={AlertTriangle}
                      title={t("Could not load your images")}
                      description={t(harborImagesError)}
                    />
                  ) : harborImagesLoading ? (
                    <div className="a8s-glass-card rounded-2xl">
                      <RowSkeletons label={t("Loading deployed images...")} />
                    </div>
                  ) : harborRegistryImages.length === 0 ? (
                    <EmptyState
                      framed
                      icon={Box}
                      title={t("No images to scan yet")}
                      description={t("Images appear here after your first deployment. You can also scan one from an external registry or a Git repository.")}
                      action={
                        <button
                          type="button"
                          onClick={() => patchState({ activeSource: "external" })}
                          className="a8s-btn-primary h-9 px-4 text-[13px]"
                        >
                          {t("Scan an external image")}
                        </button>
                      }
                    />
                  ) : (
                    <div className="a8s-glass-card overflow-hidden rounded-2xl">
                      {harborImages.length === 0 ? (
                        <EmptyState compact title={t("No images match this search.")} />
                      ) : (
                        <div role="radiogroup" aria-label={t("Registry images")}>
                          {harborImages.map((image) => (
                            <HarborImageRow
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
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-(--app-border) px-5 py-4">
                        <span className="min-w-0 truncate text-[13px] text-muted">
                          {selectedHarborImage ? (
                            <>
                              {t("Selected image")}{" "}
                              <span className="font-medium text-content">
                                {selectedHarborImage.name}:{selectedHarborImage.tag}
                              </span>
                            </>
                          ) : (
                            t("No image selected")
                          )}
                        </span>
                        <div className="flex items-center gap-2.5">
                          {selectedHarborImage ? (
                            <button
                              type="button"
                              onClick={() => patchState({ selectedHarborImageId: null })}
                              className="a8s-btn-glass h-9 px-4 text-[13px]"
                            >
                              {t("Clear")}
                            </button>
                          ) : null}
                          {scanButton}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : null}

              {state.activeSource === "external" ? (
                <div className="a8s-glass-card grid gap-5 rounded-2xl p-5 sm:p-7">
                  <Field
                    label={t("Registry URL")}
                    htmlFor="scan-registry-url"
                    hint={t("Examples: docker.io, gcr.io/my-project, ghcr.io, registry.example.com:5000")}
                    error={t(validationErrors.registryUrl)}
                  >
                    <input
                      id="scan-registry-url"
                      className="a8s-form-input"
                      value={state.externalDraft.registryUrl}
                      onChange={(event) => updateExternalDraft("registryUrl", event.target.value)}
                      placeholder="docker.io"
                    />
                  </Field>
                  <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
                    <Field
                      label={t("Image Name")}
                      htmlFor="scan-image-name"
                      error={t(validationErrors.imageName)}
                    >
                      <input
                        id="scan-image-name"
                        className="a8s-form-input"
                        value={state.externalDraft.imageName}
                        onChange={(event) => updateExternalDraft("imageName", event.target.value)}
                        placeholder="mycompany/api-service"
                      />
                    </Field>
                    <Field
                      label="Image Tag"
                      htmlFor="scan-image-tag"
                      error={t(validationErrors.imageTag)}
                    >
                      <input
                        id="scan-image-tag"
                        className="a8s-form-input"
                        value={state.externalDraft.imageTag}
                        onChange={(event) => updateExternalDraft("imageTag", event.target.value)}
                        placeholder="latest"
                      />
                    </Field>
                  </div>
                  <CredentialToggle
                    label={t("Private registry (requires authentication)")}
                    checked={state.externalDraft.privateRegistry}
                    onChange={(checked) => updateExternalDraft("privateRegistry", checked)}
                  />
                  {state.externalDraft.privateRegistry ? (
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field
                        label={t("Registry Username")}
                        htmlFor="scan-registry-user"
                        error={t(validationErrors.externalUsername)}
                      >
                        <input
                          id="scan-registry-user"
                          className="a8s-form-input"
                          value={state.externalDraft.username}
                          onChange={(event) => updateExternalDraft("username", event.target.value)}
                        />
                      </Field>
                      <Field
                        label={t("Registry Password")}
                        htmlFor="scan-registry-password"
                        error={t(validationErrors.externalPassword)}
                      >
                        <input
                          id="scan-registry-password"
                          type="password"
                          className="a8s-form-input"
                          value={state.externalDraft.password}
                          onChange={(event) => updateExternalDraft("password", event.target.value)}
                        />
                      </Field>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-(--app-border) pt-5">
                    <span className="min-w-0 text-[13px] text-muted [overflow-wrap:anywhere]">
                      {externalPreview ? (
                        <>
                          {t("Will scan")}{" "}
                          <span className="font-mono text-content">{externalPreview}</span>
                        </>
                      ) : (
                        t("This will pull the image from your registry and scan it.")
                      )}
                    </span>
                    {scanButton}
                  </div>
                </div>
              ) : null}

              {state.activeSource === "git" ? (
                <div className="a8s-glass-card grid gap-5 rounded-2xl p-5 sm:p-7">
                  <Field
                    label={t("Git Repository URL")}
                    htmlFor="scan-repository-url"
                    error={t(validationErrors.repositoryUrl)}
                  >
                    <input
                      id="scan-repository-url"
                      className="a8s-form-input"
                      value={state.gitDraft.repositoryUrl}
                      onChange={(event) => updateGitDraft("repositoryUrl", event.target.value)}
                      placeholder="https://github.com/username/repository.git"
                    />
                  </Field>
                  <CredentialToggle
                    label={t("Private repository (requires authentication)")}
                    checked={state.gitDraft.privateRepository}
                    onChange={(checked) => updateGitDraft("privateRepository", checked)}
                  />
                  {state.gitDraft.privateRepository ? (
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field
                        label={t("Repository Username")}
                        htmlFor="scan-git-user"
                        error={t(validationErrors.gitUsername)}
                      >
                        <input
                          id="scan-git-user"
                          className="a8s-form-input"
                          value={state.gitDraft.username}
                          onChange={(event) => updateGitDraft("username", event.target.value)}
                        />
                      </Field>
                      <Field
                        label={t("Repository Password / Token")}
                        htmlFor="scan-git-password"
                        error={t(validationErrors.gitPassword)}
                      >
                        <input
                          id="scan-git-password"
                          type="password"
                          className="a8s-form-input"
                          value={state.gitDraft.password}
                          onChange={(event) => updateGitDraft("password", event.target.value)}
                        />
                      </Field>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-(--app-border) pt-5">
                    <span className="min-w-0 text-[13px] text-muted [overflow-wrap:anywhere]">
                      {gitPreview ? (
                        <>
                          {t("Will build and scan")}{" "}
                          <span className="font-mono text-content">{gitPreview}</span>
                        </>
                      ) : (
                        t("This will clone, build, and scan the resulting image.")
                      )}
                    </span>
                    {scanButton}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {scanHistoryError ? <ErrorNote>{t(scanHistoryError)}</ErrorNote> : null}
              {scanHistoryLoading ? (
                <div className="a8s-glass-card rounded-2xl">
                  <RowSkeletons label={t("Loading scan history...")} />
                </div>
              ) : scanHistory.length === 0 ? (
                <EmptyState
                  framed
                  icon={History}
                  title={t("No scans yet")}
                  description={t("Every scan you run is kept here with its findings and JSON report.")}
                  action={
                    <button
                      type="button"
                      onClick={() => setActivePrimaryTab("scan")}
                      className="a8s-btn-primary h-9 px-4 text-[13px]"
                    >
                      {t("Scan images")}
                    </button>
                  }
                />
              ) : (
                <div className="a8s-glass-card overflow-hidden rounded-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-(--app-border) px-5 py-3.5">
                    <span className="text-[13px] tabular-nums text-muted">
                      {t("{0} completed, {1} running, {2} failed", [
                        scanHistoryCounts.completed,
                        scanHistoryCounts.running,
                        scanHistoryCounts.failed,
                      ])}
                    </span>
                    <button
                      type="button"
                      onClick={() => void refreshScanHistory()}
                      className="a8s-btn-glass h-9 px-4 text-[13px]"
                    >
                      <RefreshCcw size={14} />
                      {t("Refresh")}
                    </button>
                  </div>
                  <ul className="m-0 list-none p-0">
                    {scanHistory.map((scan) => (
                      <ScanHistoryRow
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
                  </ul>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <FlowSteps stage={stage} />
      )}

      {stage === "scanning" ? (
        <div className="a8s-glass-card mx-auto grid w-full max-w-2xl gap-6 rounded-2xl p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-3">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="m-0 text-lg font-semibold text-content">
                {t("Scanning for vulnerabilities...")}
              </h2>
              <span className="text-lg font-semibold tabular-nums text-content">
                {state.scanProgress}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={t("Scanning for vulnerabilities...")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={state.scanProgress}
              className="h-1.5 overflow-hidden rounded-full bg-(--app-surface-strong)"
            >
              <div
                className="h-full origin-left rounded-full bg-(--primary-fill) transition-transform duration-500 ease-out"
                style={{ transform: `scaleX(${state.scanProgress / 100})` }}
              />
            </div>
          </div>
          <ol className="m-0 grid list-none gap-3 p-0">
            {imageScannerScanLogs.map((logLine, index) => {
              const done = index < state.completedLogCount;
              const current = index === state.completedLogCount;
              return (
                <li
                  key={logLine}
                  className={cn(
                    "flex items-center gap-3 text-[13.5px]",
                    done || current ? "text-content" : "text-muted",
                  )}
                >
                  <span className="inline-flex size-4 shrink-0 items-center justify-center">
                    {done ? (
                      <Check size={15} className="text-emerald-700 dark:text-emerald-300" />
                    ) : current ? (
                      <LoaderCircle size={14} className="animate-spin" />
                    ) : (
                      <span className="size-1.5 rounded-full bg-(--app-border-strong)" />
                    )}
                  </span>
                  {logLine}
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      {stage === "results" && result && vulnerabilityCounts ? (
        <>
          <PageHeader
            title={`${result.imageName}:${result.imageTag}`}
            description={
              vulnerabilityCounts.critical + vulnerabilityCounts.high > 0
                ? t("{0} critical and {1} high severity issues. Review them before deploying.", [
                    vulnerabilityCounts.critical,
                    vulnerabilityCounts.high,
                  ])
                : t("No critical or high severity issues found.")
            }
            actions={
              <>
                <button
                  type="button"
                  onClick={() => resetToSource()}
                  className="a8s-btn-glass h-9 px-4 text-[13px]"
                >
                  {t("Scan another")}
                </button>
                <button
                  type="button"
                  onClick={() => void startScan(true)}
                  className="a8s-btn-glass h-9 px-4 text-[13px]"
                >
                  {t("Rescan")}
                </button>
                <a
                  href={`/api/image-scanner/scans/${encodeURIComponent(result.id)}/report`}
                  download={`trivy-report-${result.id}.json`}
                  className="a8s-btn-glass h-9 px-4 text-[13px] no-underline"
                >
                  {t("JSON report")}
                </a>
                <button
                  type="button"
                  onClick={() => patchState({ stage: "deploy" })}
                  className="a8s-btn-primary h-9 px-4 text-[13px]"
                >
                  {t("Deploy image")}
                </button>
              </>
            }
          />

          {scanNotice ? (
            <p role="status" className="m-0 text-[13px] text-emerald-700 dark:text-emerald-300">
              {t(scanNotice)}
            </p>
          ) : null}

          <StatStrip
            items={[
              {
                label: t("Critical"),
                value: vulnerabilityCounts.critical,
                tone: vulnerabilityCounts.critical > 0 ? "danger" : "default",
              },
              {
                label: t("High"),
                value: vulnerabilityCounts.high,
                tone: vulnerabilityCounts.high > 0 ? "warning" : "default",
              },
              { label: t("Medium"), value: vulnerabilityCounts.medium },
              { label: t("Low"), value: vulnerabilityCounts.low },
              {
                label: t("Fixable"),
                value: vulnerabilityCounts.fixableCount,
                hint: t("of {0}", [vulnerabilityCounts.total]),
              },
            ]}
          />

          <div className="a8s-glass-card overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--app-border) px-5 py-3.5">
              <SegmentedControl
                label={t("Severity")}
                value={resultFilter}
                onChange={setResultFilter}
                options={vulnerabilityFilterOrder.map((filterKey) => ({
                  value: filterKey,
                  label:
                    filterKey === "all"
                      ? t("All")
                      : filterKey === "fixable"
                        ? t("Fixable only")
                        : t(severityLabels[filterKey]),
                }))}
              />
              <label className="relative w-full sm:w-72">
                <span className="sr-only">{t("Search CVE, package, or fix...")}</span>
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={resultSearch}
                  onChange={(e) => setResultSearch(e.target.value)}
                  placeholder={t("Search CVE, package, or fix...")}
                  className="a8s-form-input pl-9"
                />
              </label>
            </div>
            {filteredVulnerabilities.length === 0 ? (
              <EmptyState
                compact
                title={
                  vulnerabilityCounts.total === 0
                    ? t("No known vulnerabilities in this image.")
                    : t("No vulnerabilities match your search or filter.")
                }
              />
            ) : (
              <div className="relative overflow-x-auto">
                <table className="a8s-table">
                  <thead>
                    <tr>
                      {["CVE ID", "Package", "Severity", "Fixed In", "CVSS Score"].map((heading) => (
                        <th key={heading}>{t(heading)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVulnerabilities.map((entry) => (
                      <tr key={entry.id}>
                        <td className="whitespace-nowrap font-mono tabular-nums">{entry.cveId}</td>
                        <td>
                          <span className="font-medium text-content">{entry.packageName}</span>{" "}
                          <span className="font-mono text-xs tabular-nums text-muted">
                            {entry.packageVersion}
                          </span>
                        </td>
                        <td className={cn("font-medium", SEVERITY_TEXT[entry.severity])}>
                          {t(severityLabels[entry.severity])}
                        </td>
                        <td className="font-mono text-xs tabular-nums">{entry.fixedIn}</td>
                        <td className="tabular-nums">{entry.cvssScore.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="m-0 border-t border-(--app-border) px-5 py-3.5 text-[13px] tabular-nums text-muted [overflow-wrap:anywhere]">
              {result.reusedResult
                ? t("Reused latest scan result")
                : t("Scanned {0}", [formatDateTime(result.scannedAtIso)])}
              {" · "}
              {result.scannerName} {result.scannerVersion} · {result.durationSeconds.toFixed(1)}s ·{" "}
              {t(result.registryLabel)} · {result.distro} · {result.architecture} ·{" "}
              {t(result.sizeLabel)} · {result.layerCount} layers · {t(result.environmentLabel)}
              <br />
              <span className="font-mono text-xs">{result.digest}</span>
            </p>
          </div>
        </>
      ) : null}

      {stage === "deploy" && result && vulnerabilityCounts ? (
        <>
          <PageHeader
            title={t("Configure deployment")}
            description={
              <>
                {t("Set up your deployment configuration for")} {result.imageName}:{result.imageTag}
              </>
            }
            actions={
              <>
                <button
                  type="button"
                  onClick={() => patchState({ stage: "results" })}
                  className="a8s-btn-glass h-9 px-4 text-[13px]"
                >
                  {t("Back to results")}
                </button>
                <button
                  type="button"
                  onClick={handleDeploy}
                  className="a8s-btn-primary h-9 px-4 text-[13px]"
                >
                  {t("Deploy now")}
                </button>
              </>
            }
          />

          {deployNotice ? (
            <p role="status" className="m-0 text-[13px] text-emerald-700 dark:text-emerald-300">
              {t(deployNotice)}
            </p>
          ) : null}

          {vulnerabilityCounts.critical + vulnerabilityCounts.high > 0 ? (
            <p className="m-0 flex items-start gap-2.5 rounded-xl bg-(--warning-bg) px-4 py-3 text-[13px] text-(--warning-fg)">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              {t("This image has {0} critical and {1} high severity vulnerabilities. Proceed with caution.", [
                vulnerabilityCounts.critical,
                vulnerabilityCounts.high,
              ])}
            </p>
          ) : null}

          <SettingsList>
            <SettingsSection
              title={t("Basic Configuration")}
              description={t("Deployment name, namespace, and scaling.")}
            >
              <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                <Field label={t("Deployment Name")} htmlFor="deploy-name">
                  <input
                    id="deploy-name"
                    className="a8s-form-input"
                    value={state.deployDraft.deploymentName}
                    onChange={(event) => updateDeployDraft("deploymentName", event.target.value)}
                    placeholder="frontend"
                  />
                </Field>
                <Field label="Namespace" htmlFor="deploy-namespace">
                  <input
                    id="deploy-namespace"
                    className="a8s-form-input"
                    value={state.deployDraft.namespace}
                    onChange={(event) => updateDeployDraft("namespace", event.target.value)}
                    placeholder="default"
                  />
                </Field>
                <Field label={t("Replicas")} htmlFor="deploy-replicas">
                  <input
                    id="deploy-replicas"
                    className="a8s-form-input tabular-nums"
                    type="number"
                    min={1}
                    value={state.deployDraft.replicas}
                    onChange={(event) =>
                      updateDeployDraft("replicas", Number(event.target.value) || 1)
                    }
                  />
                </Field>
                <Field label="Container Port" htmlFor="deploy-port">
                  <input
                    id="deploy-port"
                    className="a8s-form-input tabular-nums"
                    type="number"
                    min={1}
                    value={state.deployDraft.containerPort}
                    onChange={(event) =>
                      updateDeployDraft(
                        "containerPort",
                        Number(event.target.value) || result.containerPort,
                      )
                    }
                  />
                </Field>
              </div>
            </SettingsSection>

            <SettingsSection
              title="Environment Variables"
              description={t("Optional environment configuration.")}
              actions={
                <button
                  type="button"
                  onClick={() =>
                    updateDeployDraft("envVars", [
                      ...state.deployDraft.envVars,
                      createImageScannerEnvVar(),
                    ])
                  }
                  className="a8s-btn-glass h-9 px-4 text-[13px]"
                >
                  {t("Add variable")}
                </button>
              }
            >
              {state.deployDraft.envVars.length === 0 ? (
                <p className="m-0 text-[13px] text-muted">
                  {t("No environment variables configured")}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {state.deployDraft.envVars.map((envVar) => (
                    <div
                      key={envVar.id}
                      className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2.5"
                    >
                      <input
                        aria-label="Key"
                        className="a8s-form-input font-mono"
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
                      />
                      <input
                        aria-label="Value"
                        className="a8s-form-input font-mono"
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
                      />
                      <button
                        type="button"
                        aria-label={t("Remove")}
                        onClick={() =>
                          updateDeployDraft(
                            "envVars",
                            state.deployDraft.envVars.filter(
                              (entry) => entry.id !== envVar.id,
                            ),
                          )
                        }
                        className="a8s-btn-glass size-9 p-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </SettingsSection>
          </SettingsList>
        </>
      ) : null}
    </section>
  );
}
