"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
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
import type { DomainEndpointRecord } from "@/components/projects/workspace/ProjectDomains/DomainTypes";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type MicroserviceDomainDraft = {
  customDomain: string;
  platformSubdomain: string;
};

function domainStorageKey(projectId: string) {
  return `a8s:project-domains:${projectId}`;
}

function readSavedDomains(projectId: string): DomainEndpointRecord[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(domainStorageKey(projectId));
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as DomainEndpointRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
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
    return [
      customDomain
        ? {
            id: "monolith-custom",
            host: customDomain,
            target: currentUrl || customDomain,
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
  const isDatabaseProject = databaseDeployments.length > 0;
  const [microserviceProjectOverride, setMicroserviceProjectOverride] =
    useState<LiveMicroserviceProjectRecord | null>(null);
  const [microserviceDomainDrafts, setMicroserviceDomainDrafts] = useState<Record<string, MicroserviceDomainDraft>>(
    () => buildMicroserviceDomainDrafts(microserviceProject),
  );
  const [microserviceMutationStatus, setMicroserviceMutationStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [savedDomains, setSavedDomains] = useState<DomainEndpointRecord[]>(
    () => (microserviceProject ? [] : readSavedDomains(projectId)),
  );
  const [hostInput, setHostInput] = useState("");
  const [targetInput, setTargetInput] = useState("");
  const [showAddDomainForm, setShowAddDomainForm] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);

  const activeMicroserviceProject = microserviceProjectOverride ?? microserviceProject;
  const initialDomains = useMemo(
    () =>
      buildInitialDomains({
        databaseDeployments,
        monolithDetail,
        microserviceProject: activeMicroserviceProject,
      }),
    [databaseDeployments, monolithDetail, activeMicroserviceProject],
  );

  useEffect(() => {
    if (activeMicroserviceProject) {
      return;
    }

    window.localStorage.setItem(domainStorageKey(projectId), JSON.stringify(savedDomains));
  }, [activeMicroserviceProject, projectId, savedDomains]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const domains = activeMicroserviceProject ? initialDomains : [...initialDomains, ...savedDomains];
  const exposedMicroserviceServices = useMemo(
    () => activeMicroserviceProject?.services.filter((service) => service.exposePublic) || [],
    [activeMicroserviceProject],
  );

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
        </>
      )}
    </WorkspaceSurface>
  );
}
