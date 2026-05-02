"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  LoaderCircle,
  Plus,
  Rocket,
  Save,
  Trash2,
} from "lucide-react";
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
import {
  EmptySection,
  WorkspaceSectionHeader,
  WorkspaceSurface,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type DomainEndpointRecord = {
  id: string;
  host: string;
  target: string;
  primary: boolean;
  source: "database" | "monolith" | "microservice" | "custom";
};

type MonolithDomainMode = "generated" | "cname";

type MonolithDomainOverrideState = {
  projectId: string;
  customDomain: string | null;
  deployUrl: string | null;
  domainRecordTarget: DomainRecordTargetRecord | null;
};

function domainStorageKey(projectId: string) {
  return `a8s:project-domains:${projectId}`;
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

function normalizeWebTarget(value: string) {
  const trimmedValue = value.trim();
  if (!trimmedValue) {
    return null;
  }

  if (/^https?:\/\//i.test(trimmedValue)) {
    return trimmedValue;
  }

  if (
    /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(trimmedValue) ||
    /^[a-z0-9.-]+\.[a-z]{2,}\/.+$/i.test(trimmedValue)
  ) {
    return `https://${trimmedValue}`;
  }

  return null;
}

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
  const monolithProject = monolithDetail?.project || null;
  const [domainOverrideState, setDomainOverrideState] =
    useState<MonolithDomainOverrideState | null>(null);
  const [domainDraftState, setDomainDraftState] = useState<{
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
  const initialDomains = useMemo(
    () =>
      buildInitialDomains({
        databaseDeployments,
        monolithDetail: effectiveMonolithDetail,
        microserviceProject,
      }),
    [databaseDeployments, effectiveMonolithDetail, microserviceProject],
  );
  const [savedDomains, setSavedDomains] = useState<DomainEndpointRecord[]>([]);
  const [loadedDomainStorageKey, setLoadedDomainStorageKey] = useState<
    string | null
  >(null);
  const [hostInput, setHostInput] = useState("");
  const [targetInput, setTargetInput] = useState("");
  const currentDomainStorageKey = useMemo(
    () => domainStorageKey(projectId),
    [projectId],
  );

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

  const effectiveDomainDraft =
    monolithProject &&
    domainDraftState &&
    domainDraftState.projectId === monolithProject.id
      ? domainDraftState.value
      : activeCustomDomain || "";
  const currentCustomDomain =
    activeCustomDomain && activeCustomDomain.trim().length > 0
      ? activeCustomDomain.trim()
      : null;
  const effectiveDomainMode =
    monolithProject &&
    domainModeState &&
    domainModeState.projectId === monolithProject.id
      ? domainModeState.value
      : currentCustomDomain
        ? "cname"
        : "generated";
  const desiredCustomDomain =
    effectiveDomainMode === "cname" && effectiveDomainDraft.trim().length > 0
      ? effectiveDomainDraft.trim()
      : null;
  const domainChanged = desiredCustomDomain !== currentCustomDomain;
  const canSaveDomain =
    Boolean(monolithProject) &&
    !savingDomain &&
    domainChanged &&
    (effectiveDomainMode === "generated" || Boolean(desiredCustomDomain));
  const domainRecordType = activeDomainRecordTarget?.recordType || "CNAME";
  const domainRecordValue =
    activeDomainRecordTarget?.recordValue || "domains.autonomous-istad.com";
  const generatedDomainHost =
    effectiveDomainMode === "generated" && currentCustomDomain
      ? "Will update after save"
      : resolveDisplayHost(activeDeployUrl) || "Generated after deployment";
  const domains = monolithProject
    ? initialDomains
    : [...initialDomains, ...savedDomains];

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
  }

  async function handleCopy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // ignore clipboard failure
    }
  }

  async function handleSaveMonolithDomain(redeployAfterSave = false) {
    if (!monolithProject) {
      return;
    }

    if (effectiveDomainMode === "cname" && !desiredCustomDomain) {
      setDomainActionError("Enter a domain name or choose the generated domain.");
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
      value: result.data.customDomain || "",
    });
    setDomainModeState({
      projectId: monolithProject.id,
      value: result.data.customDomain ? "cname" : "generated",
    });

    const domainMessage = result.data.customDomain
      ? `Custom domain updated to ${result.data.customDomain}.`
      : "Custom domain cleared. Using generated domain.";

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
  }

  if (domains.length === 0 && !databaseDeployments.length && !monolithDetail && !microserviceProject) {
    return (
      <EmptySection
        title="No domains available"
        body="This project has no endpoint information yet."
      />
    );
  }

  return (
    <WorkspaceSurface className="grid gap-4" padding="16px">
      <WorkspaceSectionHeader
        title="Project domains and endpoints"
        description="Review current endpoints, generated hosts, and DNS targets for custom domains."
      />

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
                Domain routing
              </strong>
              <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                Use the generated host or connect your own CNAME domain.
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
                setDomainDraftState({
                  projectId: monolithProject.id,
                  value: "",
                });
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
                  Generated domain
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
                  value: currentCustomDomain || effectiveDomainDraft,
                });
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
                  <Globe size={15} />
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
                {desiredCustomDomain || currentCustomDomain || "app.example.com"}
              </span>
            </button>
          </div>

          {effectiveDomainMode === "cname" ? (
            <div className="grid gap-3">
              <label className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  Domain host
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
                    DNS record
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
          ) : (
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
                Platform host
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
          )}

          {domainActionError || domainOperationMessage ? (
            <p
              style={{
                ...typography.bodySm,
                color: domainActionError
                  ? "var(--dashboard-danger, #ef4444)"
                  : "var(--dashboard-muted-strong)",
                margin: 0,
              }}
            >
              {domainActionError || domainOperationMessage}
            </p>
          ) : null}

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void handleSaveMonolithDomain(false)}
              disabled={!canSaveDomain}
              style={{
                ...actionButtonStyle("accent"),
                opacity: !canSaveDomain ? 0.7 : 1,
                cursor: !canSaveDomain ? "not-allowed" : "pointer",
              }}
            >
              {savingDomain && !savingDomainWithRedeploy ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              Save domain
            </button>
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
              Save & Redeploy
            </button>
          </div>
        </div>
      ) : null}

      <div
        className="grid gap-3"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))" }}
      >
        <div
          className="grid gap-1.5"
          style={{
            padding: "14px 16px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel-soft)",
          }}
        >
          <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
            Active endpoints
          </span>
          <strong style={{ color: "var(--dashboard-text)" }}>{domains.length}</strong>
          <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
            Includes platform-provided hosts and any custom domains you add here.
          </span>
        </div>
        <div
          className="grid gap-1.5"
          style={{
            padding: "14px 16px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel-soft)",
          }}
        >
          <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
            Namespace
          </span>
          <strong style={{ color: "var(--dashboard-text)" }}>
            {databaseDeployments[0]?.namespace ||
              microserviceProject?.readiness?.namespace ||
              microserviceProject?.workspaceNamespace ||
              "Pending"}
          </strong>
          <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
            Current network space for the selected project.
          </span>
        </div>
        <div
          className="grid gap-1.5"
          style={{
            padding: "14px 16px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel-soft)",
          }}
        >
          <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
            Access mode
          </span>
          <strong style={{ color: "var(--dashboard-text)" }}>
            {isDatabaseProject
              ? "Database endpoint"
              : monolithDetail
                ? "Web deployment"
                : "Service mesh"}
          </strong>
          <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
            {isDatabaseProject
              ? `TLS ${databaseDeployments[0]?.connectionTlsEnabled ? "required" : "optional"}`
              : "Browser-friendly links and custom host bindings."}
          </span>
        </div>
      </div>

      <div className="grid gap-3">
        {domains.map((domain) => {
          const openTarget = normalizeWebTarget(domain.target) || normalizeWebTarget(domain.host);
          const canOpenInBrowser = Boolean(openTarget);
          const canOpenInConsole = isDatabaseProject && domain.source === "database";

          return (
            <div
              key={domain.id}
              className="flex items-center justify-between gap-3 flex-wrap"
              style={{
                padding: "14px 16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
              }}
            >
              <div className="grid gap-1 min-w-0">
                <span
                  className="inline-flex items-center gap-2"
                  style={{ color: "var(--dashboard-text)", ...typography.bodyStrong }}
                >
                  <Globe size={15} />
                  {domain.host}
                  {domain.primary ? (
                    <span style={{ ...typography.caption, color: "var(--dashboard-accent)" }}>
                      Primary
                    </span>
                  ) : null}
                </span>
                <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
                  Target: {domain.target}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {canOpenInConsole ? (
                  <Link
                    href={`/project/${projectId}/console`}
                    className="inline-flex items-center gap-2 no-underline"
                    style={actionButtonStyle()}
                  >
                    <ExternalLink size={14} />
                    Open Console
                  </Link>
                ) : null}
                {canOpenInBrowser && openTarget ? (
                  <a
                    href={openTarget}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 no-underline"
                    style={actionButtonStyle()}
                  >
                    <ExternalLink size={14} />
                    Open
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => void handleCopy(domain.target)}
                  style={actionButtonStyle()}
                >
                    <Copy size={14} />
                    Copy
                  </button>
                {domain.source === "custom" ? (
                  <button
                    type="button"
                    onClick={() => handleRemoveDomain(domain.id)}
                    style={actionButtonStyle()}
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {!monolithProject ? (
        <div
          className="grid gap-3"
          style={{
            padding: "16px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel-soft)",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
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
            <button
              type="button"
              onClick={handleAddDomain}
              style={actionButtonStyle("accent")}
            >
              <Plus size={14} />
              Add domain
            </button>
          </div>
        </div>
      ) : null}
    </WorkspaceSurface>
  );
}
