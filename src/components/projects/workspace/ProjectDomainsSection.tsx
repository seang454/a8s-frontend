"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Globe,
  Link2,
  LoaderCircle,
  Plus,
  Rocket,
} from "lucide-react";
import { toast } from "sonner";
import {
  syncLiveMonolithProject,
  updateLiveMonolithDomain,
} from "@/lib/live-project-client";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
  DomainRecordTargetRecord,
  LiveMicroserviceProjectRecord,
  LiveMonolithProjectDetailRecord,
} from "@/types/live-project";
import { updateLiveMicroserviceDomains } from "@/lib/live-project-client";
import {
  EmptySection,
  WorkspaceSectionHeader,
  WorkspaceSurface,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { DomainEndpointList } from "@/components/projects/workspace/ProjectDomains/DomainEndpointList";
import { DomainSummaryMetrics } from "@/components/projects/workspace/ProjectDomains/DomainSummaryMetrics";
import { MicroserviceDomainTable } from "@/components/projects/workspace/ProjectDomains/MicroserviceDomainTable";
import {
  looksLikeDomainHost,
  looksLikePlatformSubdomainLabel,
  normalizeDomainHost,
  normalizePlatformSubdomainLabel,
} from "@/components/projects/workspace/ProjectDomains/MicroserviceDomainShared";
import type { DomainEndpointRecord } from "@/components/projects/workspace/ProjectDomains/DomainTypes";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type MicroserviceDomainDraft = {
  customDomain: string;
  platformSubdomain: string;
};

type MonolithDomainMode = "generated" | "cname";

type MonolithDomainOverrideState = {
  projectId: string;
  customDomain: string | null;
  deployUrl: string | null;
  domainRecordTarget: DomainRecordTargetRecord | null;
};

const DEFAULT_PLATFORM_DOMAIN = "autonomous-istad.com";

function domainStorageKey(projectId: string) {
  return `a8s:project-domains:${projectId}`;
}

function buildMicroserviceDomainDrafts(
  microserviceProject: LiveMicroserviceProjectRecord | null,
): Record<string, MicroserviceDomainDraft> {
  if (!microserviceProject) {
    return {};
  }

  return Object.fromEntries(
    microserviceProject.services
      .filter((service) => service.exposePublic)
      .map((service) => [
        service.id,
        {
          customDomain: service.customDomain || "",
          platformSubdomain: service.platformSubdomain || "",
        },
      ]),
  );
}

function buildInitialDomains({
  databaseDeployments,
  monolithDetail,
  microserviceProject,
}: {
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}): DomainEndpointRecord[] {
  if (databaseDeployments.length > 0) {
    const latest = databaseDeployments[0];
    return latest.serviceHost
      ? [
          {
            id: `${latest.id}-primary`,
            host: latest.serviceHost,
            target: latest.servicePort
              ? `${latest.serviceHost}:${latest.servicePort}`
              : latest.serviceHost,
            primary: true,
            source: "database",
          },
        ]
      : [];
  }

  if (monolithDetail) {
    const currentUrl = monolithDetail.project.deployUrl;
    const customDomain = monolithDetail.project.customDomain;
    const customDomainTarget =
      monolithDetail.project.domainRecordTarget?.recordValue || currentUrl;
    return [
      customDomain
        ? {
            id: "monolith-custom",
            host: customDomain,
            target: customDomainTarget || customDomain,
            primary: true,
            source: "monolith",
          }
        : null,
      currentUrl
        ? {
            id: "monolith-deploy",
            host: currentUrl,
            target: currentUrl,
            primary: !customDomain,
            source: "monolith",
          }
        : null,
    ].filter((item): item is DomainEndpointRecord => item !== null);
  }

  if (microserviceProject) {
    return microserviceProject.publicUrls
      .filter((item) => item.url)
      .map((item, index) => ({
        id: `${item.serviceName}-${index}`,
        host: item.url as string,
        target: item.url as string,
        primary: item.primary,
        source: "microservice",
      }));
  }

  return [];
}

// function normalizeWebTarget(value: string) {
//   const trimmedValue = value.trim();
//   if (!trimmedValue) {
//     return null;
//   }

//   if (/^https?:\/\//i.test(trimmedValue)) {
//     return trimmedValue;
//   }

//   if (
//     /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(trimmedValue) ||
//     /^[a-z0-9.-]+\.[a-z]{2,}\/.+$/i.test(trimmedValue)
//   ) {
//     return `https://${trimmedValue}`;
//   }

//   return null;
// }

function resolveDisplayHost(value: string | null | undefined) {
  const trimmedValue = value?.trim();
  if (!trimmedValue) {
    return null;
  }

  try {
    const url = new URL(
      /^https?:\/\//i.test(trimmedValue)
        ? trimmedValue
        : `https://${trimmedValue}`,
    );
    return url.host || trimmedValue;
  } catch {
    return trimmedValue.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
  }
}

function resolvePlatformDomainRoot(
  ...values: Array<string | null | undefined>
) {
  for (const value of values) {
    const host = resolveDisplayHost(value)?.toLowerCase();
    if (
      host &&
      (host === DEFAULT_PLATFORM_DOMAIN ||
        host.endsWith(`.${DEFAULT_PLATFORM_DOMAIN}`))
    ) {
      return DEFAULT_PLATFORM_DOMAIN;
    }
  }

  return DEFAULT_PLATFORM_DOMAIN;
}

function extractPlatformDomainLabel(
  value: string | null | undefined,
  platformDomain: string,
) {
  const host = resolveDisplayHost(value)?.toLowerCase();
  if (!host || host === platformDomain || !host.endsWith(`.${platformDomain}`)) {
    return null;
  }

  const label = host.slice(0, -(platformDomain.length + 1));
  return looksLikePlatformSubdomainLabel(label) ? label : null;
}

export function ProjectDomainsSection({
  projectId,
  databaseDeployments,
  monolithDetail,
  microserviceProject,
}: {
  projectId: string;
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  return (
    <ProjectDomainsSectionContent
      key={`${projectId}:${microserviceProject?.id || "standalone"}`}
      projectId={projectId}
      databaseDeployments={databaseDeployments}
      monolithDetail={monolithDetail}
      microserviceProject={microserviceProject}
    />
  );
}

function ProjectDomainsSectionContent({
  projectId,
  databaseDeployments,
  monolithDetail,
  microserviceProject,
}: {
  projectId: string;
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  const monolithProject = monolithDetail?.project || null;
  const [domainOverrideState, setDomainOverrideState] =
    useState<MonolithDomainOverrideState | null>(null);
  const [domainDraftState, setDomainDraftState] = useState<{
    projectId: string;
    value: string;
  } | null>(null);
  const [platformDomainDraftState, setPlatformDomainDraftState] = useState<{
    projectId: string;
    value: string;
  } | null>(null);
  const [domainModeState, setDomainModeState] = useState<{
    projectId: string;
    value: MonolithDomainMode;
  } | null>(null);
  const [savingDomain, setSavingDomain] = useState(false);
  const [savingDomainWithRedeploy, setSavingDomainWithRedeploy] =
    useState(false);
  const [domainActionError, setDomainActionError] = useState<string | null>(
    null,
  );
  const [domainOperationMessage, setDomainOperationMessage] = useState<
    string | null
  >(null);
  const activeDomainOverride =
    monolithProject &&
    domainOverrideState &&
    domainOverrideState.projectId === monolithProject.id
      ? domainOverrideState
      : null;
  const activeCustomDomain =
    activeDomainOverride?.customDomain ?? monolithProject?.customDomain ?? null;
  const activeDeployUrl =
    activeDomainOverride?.deployUrl ?? monolithProject?.deployUrl ?? null;
  const activeDomainRecordTarget =
    activeDomainOverride?.domainRecordTarget ??
    monolithProject?.domainRecordTarget ??
    null;
  const effectiveMonolithDetail = useMemo(() => {
    if (!monolithDetail || !monolithProject) {
      return monolithDetail;
    }

    return {
      ...monolithDetail,
      project: {
        ...monolithProject,
        customDomain: activeCustomDomain,
        deployUrl: activeDeployUrl,
        domainRecordTarget: activeDomainRecordTarget,
      },
    };
  }, [
    activeCustomDomain,
    activeDeployUrl,
    activeDomainRecordTarget,
    monolithDetail,
    monolithProject,
  ]);
  const isDatabaseProject = databaseDeployments.length > 0;
  const [microserviceProjectOverride, setMicroserviceProjectOverride] =
    useState<LiveMicroserviceProjectRecord | null>(null);
  const [microserviceDomainDrafts, setMicroserviceDomainDrafts] = useState<
    Record<string, MicroserviceDomainDraft>
  >(() => buildMicroserviceDomainDrafts(microserviceProject));
  const [microserviceMutationStatus, setMicroserviceMutationStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const activeMicroserviceProject =
    microserviceProjectOverride ?? microserviceProject;
  const initialDomains = useMemo(
    () =>
      buildInitialDomains({
        databaseDeployments,
        monolithDetail: effectiveMonolithDetail,
        microserviceProject: activeMicroserviceProject,
      }),
    [databaseDeployments, effectiveMonolithDetail, activeMicroserviceProject],
  );
  const currentDomainStorageKey = useMemo(
    () => domainStorageKey(projectId),
    [projectId],
  );
  const [savedDomains, setSavedDomains] = useState<DomainEndpointRecord[]>([]);
  const [loadedDomainStorageKey, setLoadedDomainStorageKey] = useState<
    string | null
  >(null);
  const [hostInput, setHostInput] = useState("");
  const [targetInput, setTargetInput] = useState("");
  const [showAddDomainForm, setShowAddDomainForm] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(currentDomainStorageKey);
        if (!raw) {
          setSavedDomains([]);
          setLoadedDomainStorageKey(currentDomainStorageKey);
          return;
        }
        const parsed = JSON.parse(raw) as DomainEndpointRecord[];
        setSavedDomains(Array.isArray(parsed) ? parsed : []);
      } catch {
        setSavedDomains([]);
      } finally {
        setLoadedDomainStorageKey(currentDomainStorageKey);
      }
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [currentDomainStorageKey]);

  useEffect(() => {
    if (loadedDomainStorageKey !== currentDomainStorageKey) {
      return;
    }

    window.localStorage.setItem(
      currentDomainStorageKey,
      JSON.stringify(savedDomains),
    );
  }, [currentDomainStorageKey, loadedDomainStorageKey, savedDomains]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const domains = activeMicroserviceProject
    ? initialDomains
    : [...initialDomains, ...savedDomains];
  const exposedMicroserviceServices = useMemo(
    () =>
      activeMicroserviceProject?.services.filter(
        (service) => service.exposePublic,
      ) || [],
    [activeMicroserviceProject],
  );
  const currentCustomDomain =
    activeCustomDomain && activeCustomDomain.trim().length > 0
      ? activeCustomDomain.trim()
      : null;
  const platformDomainRoot = resolvePlatformDomainRoot(
    activeDeployUrl,
    currentCustomDomain,
  );
  const currentPlatformLabelFromCustomDomain = extractPlatformDomainLabel(
    currentCustomDomain,
    platformDomainRoot,
  );
  const currentPlatformLabelFromDeployUrl = extractPlatformDomainLabel(
    activeDeployUrl,
    platformDomainRoot,
  );
  const currentCustomDomainIsPlatform = Boolean(
    currentCustomDomain && currentPlatformLabelFromCustomDomain,
  );
  const currentPlatformLabel = currentPlatformLabelFromCustomDomain;
  const effectiveDomainDraft =
    monolithProject &&
    domainDraftState &&
    domainDraftState.projectId === monolithProject.id
      ? domainDraftState.value
      : currentCustomDomain && !currentCustomDomainIsPlatform
        ? currentCustomDomain
        : "";
  const effectivePlatformLabelDraft =
    monolithProject &&
    platformDomainDraftState &&
    platformDomainDraftState.projectId === monolithProject.id
      ? platformDomainDraftState.value
      : currentPlatformLabel || "";
  const normalizedOwnDomainDraft = normalizeDomainHost(effectiveDomainDraft);
  const normalizedPlatformLabelDraft = normalizePlatformSubdomainLabel(
    effectivePlatformLabelDraft,
  );
  const effectiveDomainMode =
    monolithProject &&
    domainModeState &&
    domainModeState.projectId === monolithProject.id
      ? domainModeState.value
      : currentCustomDomain && !currentCustomDomainIsPlatform
        ? "cname"
        : "generated";
  const platformDomainHost = normalizedPlatformLabelDraft
    ? `${normalizedPlatformLabelDraft}.${platformDomainRoot}`
    : null;
  const desiredCustomDomain =
    effectiveDomainMode === "generated"
      ? platformDomainHost
      : normalizedOwnDomainDraft || null;
  const platformLabelValid =
    !normalizedPlatformLabelDraft ||
    looksLikePlatformSubdomainLabel(normalizedPlatformLabelDraft);
  const ownDomainValid =
    Boolean(normalizedOwnDomainDraft) &&
    looksLikeDomainHost(normalizedOwnDomainDraft);
  const domainChanged = desiredCustomDomain !== currentCustomDomain;
  const canSaveDomain =
    Boolean(monolithProject) &&
    !savingDomain &&
    domainChanged &&
    (effectiveDomainMode === "generated"
      ? platformLabelValid
      : ownDomainValid);
  const domainRecordType = activeDomainRecordTarget?.recordType || "CNAME";
  const domainRecordValue =
    activeDomainRecordTarget?.recordValue || "domains.autonomous-istad.com";
  const fallbackPlatformPreview = currentCustomDomain
    ? `your-name.${platformDomainRoot}`
    : currentPlatformLabelFromDeployUrl
      ? `${currentPlatformLabelFromDeployUrl}.${platformDomainRoot}`
      : resolveDisplayHost(activeDeployUrl) || `your-name.${platformDomainRoot}`;
  const generatedDomainHost =
    platformDomainHost || fallbackPlatformPreview;
  const ownDomainPreview =
    normalizedOwnDomainDraft ||
    (currentCustomDomainIsPlatform ? null : currentCustomDomain) ||
    "app.example.com";
  const domainValidationMessage =
    effectiveDomainMode === "generated" &&
    normalizedPlatformLabelDraft &&
    !platformLabelValid
      ? "Use letters, numbers, and hyphens for the platform name."
      : effectiveDomainMode === "cname" &&
          normalizedOwnDomainDraft &&
          !ownDomainValid
        ? "Enter a valid domain, for example app.example.com."
        : null;

  function handleAddDomain() {
    const host = hostInput.trim();
    const target = targetInput.trim();
    if (!host || !target) {
      return;
    }

    setSavedDomains((current) => [
      ...current,
      {
        id: `${Date.now()}`,
        host,
        target,
        primary: current.length === 0 && initialDomains.length === 0,
        source: "custom",
      },
    ]);
    setHostInput("");
    setTargetInput("");
    setShowAddDomainForm(false);
    toast.success("Custom domain added to the local preview list.");
  }

  async function handleCopy(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = window.setTimeout(() => {
        setCopiedField(null);
        copyTimeoutRef.current = null;
      }, 1400);
    } catch {
      toast.error("Could not copy that value.");
    }
  }

  async function handleSaveMonolithDomain(redeployAfterSave = false) {
    if (!monolithProject) {
      return;
    }

    if (
      effectiveDomainMode === "generated" &&
      normalizedPlatformLabelDraft &&
      !platformLabelValid
    ) {
      setDomainActionError("Use letters, numbers, and hyphens for the platform name.");
      return;
    }

    if (effectiveDomainMode === "cname" && !normalizedOwnDomainDraft) {
      setDomainActionError("Enter your own domain or choose the platform domain.");
      return;
    }

    if (effectiveDomainMode === "cname" && !ownDomainValid) {
      setDomainActionError("Enter a valid domain, for example app.example.com.");
      return;
    }

    setSavingDomain(true);
    setSavingDomainWithRedeploy(redeployAfterSave);
    setDomainActionError(null);
    setDomainOperationMessage(null);

    const result = await updateLiveMonolithDomain(
      monolithProject.id,
      desiredCustomDomain,
    );

    if (!result.ok || !result.data) {
      setDomainActionError(result.message || "Could not update the custom domain.");
      setSavingDomain(false);
      setSavingDomainWithRedeploy(false);
      return;
    }

    setDomainOverrideState({
      projectId: monolithProject.id,
      customDomain: result.data.customDomain,
      deployUrl: result.data.url || monolithProject.deployUrl,
      domainRecordTarget:
        result.data.domainRecordTarget || monolithProject.domainRecordTarget,
    });
    setDomainDraftState({
      projectId: monolithProject.id,
      value:
        result.data.customDomain &&
        !extractPlatformDomainLabel(result.data.customDomain, platformDomainRoot)
          ? result.data.customDomain
          : "",
    });
    setPlatformDomainDraftState({
      projectId: monolithProject.id,
      value:
        extractPlatformDomainLabel(result.data.customDomain, platformDomainRoot) || "",
    });
    setDomainModeState({
      projectId: monolithProject.id,
      value:
        result.data.customDomain &&
        !extractPlatformDomainLabel(result.data.customDomain, platformDomainRoot)
          ? "cname"
          : "generated",
    });

    const savedPlatformLabel = extractPlatformDomainLabel(
      result.data.customDomain,
      platformDomainRoot,
    );
    const domainMessage = savedPlatformLabel
      ? `Platform domain updated to ${result.data.customDomain}.`
      : result.data.customDomain
        ? `Own domain updated to ${result.data.customDomain}.`
        : "Using the default generated platform domain.";

    if (redeployAfterSave) {
      const syncResult = await syncLiveMonolithProject(monolithProject.id);
      if (!syncResult.ok) {
        setDomainActionError(
          syncResult.message ||
            "Domain was updated, but could not trigger a redeploy.",
        );
        setDomainOperationMessage(`${domainMessage} Redeploy was not started.`);
        setSavingDomain(false);
        setSavingDomainWithRedeploy(false);
        return;
      }

      const rawQueueItemId =
        syncResult.data && "queueItemId" in syncResult.data
          ? syncResult.data.queueItemId
          : null;
      const queueItemText =
        typeof rawQueueItemId === "number" || typeof rawQueueItemId === "string"
          ? ` Queue item #${String(rawQueueItemId)}.`
          : "";
      setDomainOperationMessage(`${domainMessage} Redeploy queued.${queueItemText}`);
      setSavingDomain(false);
      setSavingDomainWithRedeploy(false);
      return;
    }

    setDomainOperationMessage(domainMessage);
    setSavingDomain(false);
    setSavingDomainWithRedeploy(false);
  }

  function handleRemoveDomain(domainId: string) {
    setSavedDomains((current) => current.filter((domain) => domain.id !== domainId));
    toast.success("Custom domain removed from the local preview list.");
  }

  async function handleSaveMicroserviceDomains() {
    if (!activeMicroserviceProject || exposedMicroserviceServices.length === 0) {
      return;
    }

    setMicroserviceMutationStatus("loading");

    const result = await updateLiveMicroserviceDomains(
      projectId,
      exposedMicroserviceServices.map((service) => ({
        serviceId: service.id,
        customDomain: (microserviceDomainDrafts[service.id]?.customDomain || "").trim() || null,
        platformSubdomain: (microserviceDomainDrafts[service.id]?.platformSubdomain || "").trim() || null,
      })),
    );

    if (!result.ok || !result.data || result.data.kind !== "microservices") {
      setMicroserviceMutationStatus("error");
      toast.error(result.message || "Could not update the microservice domains.");
      return;
    }

    setMicroserviceProjectOverride(result.data.project);
    setMicroserviceDomainDrafts(buildMicroserviceDomainDrafts(result.data.project));
    setMicroserviceMutationStatus("success");
    toast.success("Custom domains saved. A fresh deployment has been queued.");
  }

  if (domains.length === 0 && !databaseDeployments.length && !monolithDetail && !activeMicroserviceProject) {
    return (
      <EmptySection
        title="No domains available"
        body="This project has no endpoint information yet."
      />
    );
  }

  const namespace =
    databaseDeployments[0]?.namespace ||
    activeMicroserviceProject?.readiness?.namespace ||
    activeMicroserviceProject?.workspaceNamespace ||
    "Pending";
  const mode = isDatabaseProject ? "Database" : monolithDetail ? "Web" : "Microservices";
  const modeHelper = isDatabaseProject
    ? `TLS ${databaseDeployments[0]?.connectionTlsEnabled ? "required" : "optional"}`
    : activeMicroserviceProject
      ? "Each exposed service can have its own domain."
      : "Browser-facing endpoints.";

  return (
    <WorkspaceSurface className="grid gap-4" padding="16px">
      <WorkspaceSectionHeader
        title={activeMicroserviceProject ? "Domains" : "Project domains and endpoints"}
        description={
          activeMicroserviceProject
            ? "Manage public service URLs and custom domains."
            : "Review current endpoints and attach extra custom domains."
        }
      />

      {activeMicroserviceProject ? null : (
        <DomainSummaryMetrics
          endpointCount={domains.length}
          namespace={namespace}
          mode={mode}
          modeHelper={modeHelper}
        />
      )}

      {monolithProject ? (
        <div
          className="grid gap-3"
          style={{
            padding: "16px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
          }}
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="grid gap-1">
              <strong
                style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}
              >
                Domain name
              </strong>
              <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                Choose an A8S platform name or connect a domain you own with CNAME.
              </span>
            </div>
          </div>

          <div
            role="radiogroup"
            aria-label="Domain mode"
            className="grid gap-2"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 230px), 1fr))",
            }}
          >
            <button
              type="button"
              role="radio"
              aria-checked={effectiveDomainMode === "generated"}
              onClick={() => {
                setDomainModeState({
                  projectId: monolithProject.id,
                  value: "generated",
                });
                setDomainActionError(null);
              }}
              disabled={savingDomain}
              className="grid gap-1 border-0 text-left"
              style={{
                padding: "12px",
                borderRadius: borderRadius.lg,
                border:
                  effectiveDomainMode === "generated"
                    ? "1px solid var(--dashboard-accent)"
                    : "1px solid var(--dashboard-border)",
                background:
                  effectiveDomainMode === "generated"
                    ? "var(--dashboard-accent-soft)"
                    : "var(--dashboard-panel-soft)",
                color: "var(--dashboard-text)",
                cursor: savingDomain ? "not-allowed" : "pointer",
              }}
            >
              <span
                className="inline-flex items-center justify-between gap-2"
                style={{ ...typography.bodyStrong }}
              >
                <span className="inline-flex items-center gap-2">
                  <Globe size={15} />
                  A8S platform domain
                </span>
                {effectiveDomainMode === "generated" ? <Check size={15} /> : null}
              </span>
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                  overflowWrap: "anywhere",
                }}
              >
                {generatedDomainHost}
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={effectiveDomainMode === "cname"}
              onClick={() => {
                setDomainModeState({
                  projectId: monolithProject.id,
                  value: "cname",
                });
                setDomainDraftState({
                  projectId: monolithProject.id,
                  value:
                    currentCustomDomain && !currentCustomDomainIsPlatform
                      ? currentCustomDomain
                      : effectiveDomainDraft,
                });
                setDomainActionError(null);
              }}
              disabled={savingDomain}
              className="grid gap-1 border-0 text-left"
              style={{
                padding: "12px",
                borderRadius: borderRadius.lg,
                border:
                  effectiveDomainMode === "cname"
                    ? "1px solid var(--dashboard-accent)"
                    : "1px solid var(--dashboard-border)",
                background:
                  effectiveDomainMode === "cname"
                    ? "var(--dashboard-accent-soft)"
                    : "var(--dashboard-panel-soft)",
                color: "var(--dashboard-text)",
                cursor: savingDomain ? "not-allowed" : "pointer",
              }}
            >
              <span
                className="inline-flex items-center justify-between gap-2"
                style={{ ...typography.bodyStrong }}
              >
                <span className="inline-flex items-center gap-2">
                  <Link2 size={15} />
                  Own domain (CNAME)
                </span>
                {effectiveDomainMode === "cname" ? <Check size={15} /> : null}
              </span>
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                  overflowWrap: "anywhere",
                }}
              >
                {ownDomainPreview}
              </span>
            </button>
          </div>

          {effectiveDomainMode === "generated" ? (
            <div className="grid gap-3">
              <label className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  Platform name
                </span>
                <div
                  className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                >
                  <input
                    value={effectivePlatformLabelDraft}
                    onChange={(event) =>
                      setPlatformDomainDraftState({
                        projectId: monolithProject.id,
                        value: event.target.value,
                      })
                    }
                    placeholder="tochratana"
                    disabled={savingDomain}
                    style={{
                      minHeight: 40,
                      padding: "0 12px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel-soft)",
                      color: "var(--dashboard-text)",
                      outline: "none",
                      ...typography.bodySm,
                    }}
                  />
                  <span
                    style={{
                      minHeight: 40,
                      display: "inline-flex",
                      alignItems: "center",
                      padding: "0 12px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel-soft)",
                      color: "var(--dashboard-muted-strong)",
                      overflowWrap: "anywhere",
                      wordBreak: "break-word",
                      ...typography.bodySm,
                    }}
                  >
                    .{platformDomainRoot}
                  </span>
                </div>
              </label>

              <div
                className="grid gap-1"
                style={{
                  padding: "12px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel-soft)",
                }}
              >
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  Preview
                </span>
                <strong
                  style={{
                    ...typography.bodySm,
                    color: "var(--dashboard-text)",
                    overflowWrap: "anywhere",
                  }}
                >
                  {generatedDomainHost}
                </strong>
              </div>
            </div>
          ) : (
            <div className="grid gap-3">
              <label className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  Own domain
                </span>
                <input
                  value={effectiveDomainDraft}
                  onChange={(event) =>
                    setDomainDraftState({
                      projectId: monolithProject.id,
                      value: event.target.value,
                    })
                  }
                  placeholder="app.example.com"
                  disabled={savingDomain}
                  style={{
                    minHeight: 40,
                    padding: "0 12px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel-soft)",
                    color: "var(--dashboard-text)",
                    outline: "none",
                    ...typography.bodySm,
                  }}
                />
              </label>

              <div
                className="grid gap-2"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
                }}
              >
                <div
                  className="grid gap-1"
                  style={{
                    padding: "12px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel-soft)",
                  }}
                >
                  <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                    DNS name
                  </span>
                  <strong
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-text)",
                      overflowWrap: "anywhere",
                      fontFamily:
                        'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                    }}
                  >
                    {ownDomainPreview}
                  </strong>
                </div>
                <div
                  className="grid gap-1"
                  style={{
                    padding: "12px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel-soft)",
                  }}
                >
                  <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                    DNS type
                  </span>
                  <strong style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                    {domainRecordType}
                  </strong>
                </div>
                <div
                  className="grid gap-1"
                  style={{
                    padding: "12px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel-soft)",
                  }}
                >
                  <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                    Target
                  </span>
                  <strong
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-text)",
                      overflowWrap: "anywhere",
                      fontFamily:
                        'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                    }}
                  >
                    {domainRecordValue}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {domainActionError || domainValidationMessage || domainOperationMessage ? (
            <p
              style={{
                ...typography.bodySm,
                color: domainActionError || domainValidationMessage
                  ? "var(--dashboard-danger, #ef4444)"
                  : "var(--dashboard-muted-strong)",
                margin: 0,
              }}
            >
              {domainActionError || domainValidationMessage || domainOperationMessage}
            </p>
          ) : null}

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void handleSaveMonolithDomain(true)}
              disabled={!canSaveDomain}
              style={{
                ...actionButtonStyle("accent"),
                opacity: !canSaveDomain ? 0.7 : 1,
                cursor: !canSaveDomain ? "not-allowed" : "pointer",
              }}
            >
              {savingDomain && savingDomainWithRedeploy ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Rocket size={14} />
              )}
              Save & redeploy
            </button>
          </div>
        </div>
      ) : null}

      {activeMicroserviceProject ? (
        <MicroserviceDomainTable
          project={activeMicroserviceProject}
          drafts={microserviceDomainDrafts}
          onDraftChange={(serviceId, field, value) =>
            setMicroserviceDomainDrafts((current) => ({
              ...current,
              [serviceId]: {
                customDomain: current[serviceId]?.customDomain || "",
                platformSubdomain: current[serviceId]?.platformSubdomain || "",
                [field]: value,
              },
            }))
          }
          onSave={() => void handleSaveMicroserviceDomains()}
          saving={microserviceMutationStatus === "loading"}
          copiedField={copiedField}
          onCopy={handleCopy}
        />
      ) : (
        <>
          <DomainEndpointList
            domains={domains}
            projectId={projectId}
            isDatabaseProject={isDatabaseProject}
            copiedField={copiedField}
            onCopy={handleCopy}
            onRemoveDomain={handleRemoveDomain}
          />

          {!monolithProject ? (
            <div
              className="grid gap-3"
              style={{
                padding: "16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel-soft)",
              }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="grid gap-1">
                  <strong style={{ color: "var(--dashboard-text)", ...typography.bodyStrong }}>
                    Custom domains
                  </strong>
                  <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
                    Add extra domains for local preview and workspace tracking.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddDomainForm((current) => !current)}
                  style={actionButtonStyle("accent")}
                >
                  <Plus size={14} />
                  {showAddDomainForm ? "Close" : "Add domain"}
                </button>
              </div>

              {showAddDomainForm ? (
                <div
                  className="grid gap-3"
                  style={{
                    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                  }}
                >
                  <label className="grid gap-1.5">
                    <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                      Domain host
                    </span>
                    <input
                      value={hostInput}
                      onChange={(event) => setHostInput(event.target.value)}
                      placeholder="app.example.com"
                      style={{
                        minHeight: 40,
                        padding: "0 12px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        outline: "none",
                        ...typography.bodySm,
                      }}
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                      Target
                    </span>
                    <input
                      value={targetInput}
                      onChange={(event) => setTargetInput(event.target.value)}
                      placeholder="https://service.autonomous-istad.com"
                      style={{
                        minHeight: 40,
                        padding: "0 12px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        outline: "none",
                        ...typography.bodySm,
                      }}
                    />
                  </label>
                  <div className="flex items-end">
                    <button type="button" onClick={handleAddDomain} style={actionButtonStyle("accent")}>
                      <Plus size={14} />
                      Add
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </WorkspaceSurface>
  );
}
