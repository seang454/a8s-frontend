"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Copy, ExternalLink, Globe, Plus, Trash2 } from "lucide-react";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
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
  const isDatabaseProject = databaseDeployments.length > 0;
  const initialDomains = useMemo(
    () =>
      buildInitialDomains({
        databaseDeployments,
        monolithDetail,
        microserviceProject,
      }),
    [databaseDeployments, monolithDetail, microserviceProject],
  );
  const [savedDomains, setSavedDomains] = useState<DomainEndpointRecord[]>([]);
  const [hostInput, setHostInput] = useState("");
  const [targetInput, setTargetInput] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(domainStorageKey(projectId));
      if (!raw) {
        setSavedDomains([]);
        return;
      }
      const parsed = JSON.parse(raw) as DomainEndpointRecord[];
      setSavedDomains(Array.isArray(parsed) ? parsed : []);
    } catch {
      setSavedDomains([]);
    }
  }, [projectId]);

  useEffect(() => {
    window.localStorage.setItem(
      domainStorageKey(projectId),
      JSON.stringify(savedDomains),
    );
  }, [projectId, savedDomains]);

  const domains = [...initialDomains, ...savedDomains];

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
        description="Review current endpoints and attach extra custom domains while backend domain management is still mocked."
      />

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

      <div
        className="grid gap-3"
        style={{
          padding: "16px",
          borderRadius: borderRadius.lg,
          border: "1px solid var(--dashboard-border)",
          background: "var(--dashboard-panel-soft)",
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
    </WorkspaceSurface>
  );
}
