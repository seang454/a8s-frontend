"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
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
  DetailField,
  EmptySection,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { DomainEndpointList } from "@/components/projects/workspace/ProjectDomains/DomainEndpointList";
import { MicroserviceDomainTable } from "@/components/projects/workspace/ProjectDomains/MicroserviceDomainTable";
import {
  looksLikeDomainHost,
  looksLikePlatformSubdomainLabel,
  normalizeDomainHost,
  normalizePlatformSubdomainLabel,
} from "@/components/projects/workspace/ProjectDomains/MicroserviceDomainShared";
import type { DomainEndpointRecord } from "@/components/projects/workspace/ProjectDomains/DomainTypes";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Field, SettingsList, SettingsSection } from "@/components/ui/settings-section";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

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

const DEFAULT_PLATFORM_DOMAIN = "seang.shop";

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
  const { t } = useDashboardI18n();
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
    activeDomainRecordTarget?.recordValue || "domains.seang.shop";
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
    toast.success(translateNow("Custom domain added to the local preview list."));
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
      toast.error(translateNow("Could not copy that value."));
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
    toast.success(translateNow("Custom domain removed from the local preview list."));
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
      toast.error(result.message || translateNow("Could not update the microservice domains."));
      return;
    }

    setMicroserviceProjectOverride(result.data.project);
    setMicroserviceDomainDrafts(buildMicroserviceDomainDrafts(result.data.project));
    setMicroserviceMutationStatus("success");
    toast.success(translateNow("Custom domains saved. A fresh deployment has been queued."));
  }

  if (domains.length === 0 && !databaseDeployments.length && !monolithDetail && !activeMicroserviceProject) {
    return (
      <EmptySection
        title={t("No domains available")}
        body="This project has no endpoint information yet."
      />
    );
  }

  const domainFeedback = domainActionError || domainValidationMessage || domainOperationMessage;
  const domainFeedbackIsError = Boolean(domainActionError || domainValidationMessage);

  if (activeMicroserviceProject) {
    return (
      <div className="grid grid-cols-1 gap-6">
        <PageHeader
          title="Domains"
          description={t("Manage public service URLs and custom domains.")}
        />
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
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        title={t("Project domains and endpoints")}
        description={
          isDatabaseProject
            ? t(
                databaseDeployments[0]?.connectionTlsEnabled
                  ? "Where this database accepts connections. TLS is required."
                  : "Where this database accepts connections. TLS is optional.",
              )
            : t("Where people reach this project, and the domain it answers on.")
        }
      />

      <SettingsList>
        <SettingsSection
          title={t("Endpoints")}
          description={t("Public addresses available right now.")}
        >
          {domains.length > 0 ? (
            <DomainEndpointList
              domains={domains}
              projectId={projectId}
              isDatabaseProject={isDatabaseProject}
              copiedField={copiedField}
              onCopy={handleCopy}
              onRemoveDomain={handleRemoveDomain}
            />
          ) : (
            <p className="m-0 text-[13px] text-muted">
              {t("No public address yet. It appears here after the first successful deployment.")}
            </p>
          )}
        </SettingsSection>

        {monolithProject ? (
          <SettingsSection
            title={t("Domain name")}
            description={t("Choose an A8S platform name or connect a domain you own with CNAME.")}
          >
            <div className="grid grid-cols-1 gap-5">
              <SegmentedControl
                label={t("Domain mode")}
                value={effectiveDomainMode}
                onChange={(mode) => {
                  setDomainModeState({
                    projectId: monolithProject.id,
                    value: mode,
                  });
                  if (mode === "cname") {
                    setDomainDraftState({
                      projectId: monolithProject.id,
                      value:
                        currentCustomDomain && !currentCustomDomainIsPlatform
                          ? currentCustomDomain
                          : effectiveDomainDraft,
                    });
                  }
                  setDomainActionError(null);
                }}
                options={[
                  { value: "generated", label: t("A8S platform domain"), disabled: savingDomain },
                  { value: "cname", label: t("Own domain (CNAME)"), disabled: savingDomain },
                ]}
                className="justify-self-start"
              />

              {effectiveDomainMode === "generated" ? (
                <Field
                  label={t("Platform name")}
                  htmlFor="platform-domain"
                  hint={
                    <>
                      {t("Preview")}:{" "}
                      <span className="font-mono text-content [overflow-wrap:anywhere]">
                        {generatedDomainHost}
                      </span>
                    </>
                  }
                >
                  <div className="flex max-w-lg items-center gap-2.5">
                    <input
                      id="platform-domain"
                      className="a8s-form-input min-w-0 flex-1"
                      value={effectivePlatformLabelDraft}
                      onChange={(event) =>
                        setPlatformDomainDraftState({
                          projectId: monolithProject.id,
                          value: event.target.value,
                        })
                      }
                      placeholder="my-app"
                      disabled={savingDomain}
                    />
                    <span className="shrink-0 text-[13px] text-muted">.{platformDomainRoot}</span>
                  </div>
                </Field>
              ) : (
                <>
                  <Field label={t("Own domain")} htmlFor="own-domain" className="max-w-lg">
                    <input
                      id="own-domain"
                      className="a8s-form-input"
                      value={effectiveDomainDraft}
                      onChange={(event) =>
                        setDomainDraftState({
                          projectId: monolithProject.id,
                          value: event.target.value,
                        })
                      }
                      placeholder="app.example.com"
                      disabled={savingDomain}
                    />
                  </Field>
                  <div className="grid grid-cols-1 gap-3">
                    <p className="m-0 text-[13px] text-muted">
                      {t("Add this record at your DNS provider, then save.")}
                    </p>
                    <div className="grid gap-x-6 gap-y-4 border-y border-(--app-border) py-4 sm:grid-cols-[90px_minmax(0,1fr)_minmax(0,1fr)]">
                      <DetailField label={t("DNS type")} value={domainRecordType} />
                      <DetailField label={t("DNS name")} value={ownDomainPreview} monospace />
                      <DetailField label={t("Target")} value={domainRecordValue} monospace />
                    </div>
                  </div>
                </>
              )}

              {domainFeedback ? (
                <p
                  role={domainFeedbackIsError ? "alert" : "status"}
                  className={`m-0 text-[13px] ${
                    domainFeedbackIsError ? "text-rose-700 dark:text-rose-300" : "text-soft"
                  }`}
                >
                  {t(domainFeedback)}
                </p>
              ) : null}

              <button
                type="button"
                onClick={() => void handleSaveMonolithDomain(true)}
                disabled={!canSaveDomain}
                className="a8s-btn-primary h-9 justify-self-start px-4 text-[13px]"
              >
                {savingDomain && savingDomainWithRedeploy ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : null}
                {t("Save & redeploy")}
              </button>
            </div>
          </SettingsSection>
        ) : (
          <SettingsSection
            title={t("Custom domains")}
            description={t("Add extra domains for local preview and workspace tracking.")}
            actions={
              <button
                type="button"
                onClick={() => setShowAddDomainForm((current) => !current)}
                className="a8s-btn-glass h-9 px-4 text-[13px]"
              >
                {showAddDomainForm ? t("Close") : t("Add domain")}
              </button>
            }
          >
            {showAddDomainForm ? (
              <div className="grid items-end gap-x-5 gap-y-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                <Field label={t("Domain host")} htmlFor="custom-domain-host">
                  <input
                    id="custom-domain-host"
                    className="a8s-form-input"
                    value={hostInput}
                    onChange={(event) => setHostInput(event.target.value)}
                    placeholder="app.example.com"
                  />
                </Field>
                <Field label={t("Target")} htmlFor="custom-domain-target">
                  <input
                    id="custom-domain-target"
                    className="a8s-form-input"
                    value={targetInput}
                    onChange={(event) => setTargetInput(event.target.value)}
                    placeholder="https://service.seang.shop"
                  />
                </Field>
                <button
                  type="button"
                  onClick={handleAddDomain}
                  className="a8s-btn-primary h-9 px-5 text-[13px]"
                >
                  {t("Add")}
                </button>
              </div>
            ) : (
              <p className="m-0 text-[13px] text-muted">
                {t("Domains you add are listed with the endpoints above.")}
              </p>
            )}
          </SettingsSection>
        )}
      </SettingsList>
    </div>
  );
}
