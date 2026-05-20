"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { GitBranch, Globe, Rocket, RotateCcw, Server } from "lucide-react";
import { toast } from "sonner";
import { formatDetailedDeploymentTimestamp } from "@/lib/database-deployment-ui";
import { MicroserviceCanvasPageContent } from "@/components/projects/MicroserviceCanvasPageContent";
import { ProjectHeroHeader } from "@/components/projects/ProjectHeroHeader";
import { ConnectionMetric } from "@/components/projects/LiveProjectDetail/ConnectionMetric";
import { MicroserviceRedeployConfirmModal } from "@/components/projects/LiveProjectDetail/MicroserviceRedeployConfirmModal";
import { MicroserviceRollbackModal } from "@/components/projects/LiveProjectDetail/MicroserviceRollbackModal";
import { MicroserviceWebhookSettingsCard } from "@/components/projects/LiveProjectDetail/MicroserviceWebhookSettingsCard";
import { ProjectLinkMetric } from "@/components/projects/LiveProjectDetail/ProjectLinkMetric";
import { PublicEndpointsCard } from "@/components/projects/LiveProjectDetail/PublicEndpointsCard";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { ProjectSettingsSection } from "@/components/projects/workspace/ProjectSettingsSection";
import { ProjectDomainsSection } from "@/components/projects/workspace/ProjectDomainsSection";
import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
import { MonolithBenchmarkView } from "@/components/projects/LiveProjectDetail/MonolithBenchmarkView";
import { 
  getLiveMonolithProjectStatusPalette,
  fetchLiveMicroserviceWebhook,
  deleteLiveApplicationProject,
  redeployLiveMicroserviceProject,
  rollbackLiveMicroserviceProject,
} from "@/lib/live-project-client";
import { formatDeploymentAge } from "@/lib/database-deployment-ui";
import {
  parsePositiveInteger,
  resolveJenkinsJobName,
} from "@/lib/monolith-deployment";

import type {
  LiveMicroserviceProjectRecord,
  LiveMonolithWebhookRecord,
  LiveMicroserviceProjectServiceRecord,
} from "@/types/live-project";

type MicroserviceProjectDetailViewProps = {
  project: LiveMicroserviceProjectRecord;
  releases: LiveMicroserviceProjectServiceRecord[];
  projectId: string;
};

type ActiveTab =
  | "overview"
  | "versions"
  | "architecture"
  | "webhook"
  | "domains"
  | "settings"
  | "benchmark";

function resolveActiveTab(value: string | null): ActiveTab {
  if (value === "canvas") {
    return "architecture";
  }

  return value === "overview" ||
    value === "versions" ||
    value === "architecture" ||
    value === "webhook" ||
    value === "domains" ||
    value === "settings" ||
    value === "benchmark"
    ? value
    : "overview";
}

export function MicroserviceProjectDetailView({
  project,
  releases,
  projectId,
}: MicroserviceProjectDetailViewProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = resolveActiveTab(searchParams.get("tab"));
  const [removalModalOpen, setRemovalModalOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [webhook, setWebhook] = useState<LiveMonolithWebhookRecord | null>(
    null,
  );
  const [redeploying, setRedeploying] = useState(false);
  const [redeployConfirmOpen, setRedeployConfirmOpen] = useState(false);
  const [rollbackModalOpen, setRollbackModalOpen] = useState(false);
  const [selectedRollbackSnapshotId, setSelectedRollbackSnapshotId] = useState<
    string | null
  >(null);
  const [rollbacking, setRollbacking] = useState(false);
  const [removingProject, setRemovingProject] = useState(false);

  const fetchWebhook = useCallback(async () => {
    const result = await fetchLiveMicroserviceWebhook(projectId);
    if (result.ok && result.data) {
      setWebhook(result.data);
    }
  }, [projectId]);

  useEffect(() => {
    if (activeTab !== "webhook" || webhook) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void fetchWebhook();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [activeTab, fetchWebhook, webhook]);

  const tabLabels: Record<ActiveTab, string> = {
    overview: "Overview",
    versions: "Versions",
    architecture: "Architecture",
    webhook: "Webhook",
    domains: "Domains",
    settings: "Settings",
    benchmark: "Testing Kit",
  };

  const handleTabChange = (tab: ActiveTab) => {
    if (tab === activeTab) {
      return;
    }

    if (tab === "webhook" && !webhook) {
      void fetchWebhook();
    }

    const params = new URLSearchParams(searchParams);
    params.set("tab", tab);
    router.replace(`?${params.toString()}`);
  };

  const handleCopy = async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };

  const handleMicroserviceRollbackClick = (snapshotId?: string | null) => {
    if (!project.rollbackAvailable || !project.rollbackOptions.length) {
      toast.error(
        project.rollbackUnavailableReason ||
          "No previous stable microservice deployment is available to roll back to.",
      );
      return;
    }

    setSelectedRollbackSnapshotId((current) => {
      if (
        current &&
        project.rollbackOptions.some((option) => option.snapshotId === current)
      ) {
        if (
          snapshotId &&
          project.rollbackOptions.some(
            (option) => option.snapshotId === snapshotId,
          )
        ) {
          return snapshotId;
        }

        return current;
      }
      return project.rollbackOptions[0]?.snapshotId ?? null;
    });
    setRollbackModalOpen(true);
  };

  const handleMicroserviceRollbackConfirm = async () => {
    if (!selectedRollbackSnapshotId || rollbacking) {
      return;
    }

    setRollbacking(true);
    const result = await rollbackLiveMicroserviceProject(
      projectId,
      selectedRollbackSnapshotId,
    );

    if (result.ok && result.data?.kind === "microservices") {
      toast.success("Rollback queued");
      const rolledBackProject = result.data
        .project as LiveMicroserviceProjectRecord;
      const queueItemId = parsePositiveInteger(rolledBackProject.queueItemId);
      const jenkinsJobName = resolveJenkinsJobName(
        rolledBackProject.jenkinsJobName,
      );

      setRollbackModalOpen(false);

      if (queueItemId) {
        const nextUrl = new URL("/project/new/deploy", window.location.origin);
        nextUrl.searchParams.set("architecture", "microservices");
        nextUrl.searchParams.set("projectId", rolledBackProject.id);
        nextUrl.searchParams.set("projectName", rolledBackProject.name);
        nextUrl.searchParams.set("queueItemId", String(queueItemId));
        nextUrl.searchParams.set("jenkinsJobName", jenkinsJobName);
        nextUrl.searchParams.set("mode", "rollback");
        router.push(`${nextUrl.pathname}?${nextUrl.searchParams.toString()}`);
        setRollbacking(false);
        return;
      }

      router.refresh();
    } else {
      toast.error(result.message || "Rollback failed");
    }

    setRollbacking(false);
  };

  const handleRedeploy = async () => {
    if (redeploying) {
      return;
    }

    setRedeploying(true);
    const result = await redeployLiveMicroserviceProject(projectId);

    if (result.ok) {
      toast.success("Redeploy queued");
      if (result.data?.kind === "microservices") {
        const redeployedProject = result.data
          .project as LiveMicroserviceProjectRecord;
        const queueItemId = parsePositiveInteger(redeployedProject.queueItemId);
        const jenkinsJobName = resolveJenkinsJobName(
          redeployedProject.jenkinsJobName,
        );

        if (queueItemId) {
          const nextUrl = new URL(
            "/project/new/deploy",
            window.location.origin,
          );
          nextUrl.searchParams.set("architecture", "microservices");
          nextUrl.searchParams.set("projectId", redeployedProject.id);
          nextUrl.searchParams.set("projectName", redeployedProject.name);
          nextUrl.searchParams.set("queueItemId", String(queueItemId));
          nextUrl.searchParams.set("jenkinsJobName", jenkinsJobName);
          router.push(`${nextUrl.pathname}?${nextUrl.searchParams.toString()}`);
          setRedeploying(false);
          return;
        }
      }

      router.refresh();
    } else {
      toast.error(result.message || "Redeploy failed");
    }

    setRedeploying(false);
  };

  const handleRemoveProject = async () => {
    if (removingProject) {
      return;
    }

    setRemovingProject(true);
    const result = await deleteLiveApplicationProject(projectId);

    if (result.ok) {
      toast.success("Project removed.");
      setRemovalModalOpen(false);
      router.replace("/project");
      return;
    }

    toast.error(result.message || "Could not remove the project.");
    setRemovingProject(false);
  };

  const statusPalette = getLiveMonolithProjectStatusPalette(project.status);
  const publicEntries = project.publicUrls || [];

  return (
    <div className="grid gap-6 w-full">
      <ProjectDetailHeader
        projectId={projectId}
        projectName={project.name}
        showActionButton={false}
        showBreadcrumbChevron={false}
        sectionLabel={tabLabels[activeTab]}
      />
      <ProjectHeroHeader
        title={project.name}
        subtitle="Microservices Workspace"
        status={statusPalette}
        logoSrc={null}
        onRemove={() => setRemovalModalOpen(true)}
        alias={project.alias}
        operatorNote={project.operatorNote}
        maintenanceMode={project.maintenanceMode}
      />

      <div className="flex items-center gap-2 border-b border-(--dashboard-border) pb-px overflow-x-auto">
        {(Object.keys(tabLabels) as ActiveTab[]).map((tabKey) => (
          <button
            key={tabKey}
            onClick={() => handleTabChange(tabKey)}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tabKey
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground hover:border-(--dashboard-border)"
            }`}
            style={{
              background: "transparent",
              borderTop: "none",
              borderLeft: "none",
              borderRight: "none",
            }}
          >
            {tabLabels[tabKey]}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="grid gap-6">
          <div
            className="grid gap-5"
            style={{
              gridTemplateColumns:
                "repeat(auto-fill, minmax(min(340px, 100%), 1fr))",
            }}
          >
           <ProjectLinkMetric
              label="Public Endpoint"
              value={
                project.status === "DEPLOYING" ?
                "Pending..." :
                project.status === "FAILED"
                  ? "No public url available"
                  : project.deployUrl || "Resolving..."
              }
              icon={<Globe className="w-4 h-4" />}
            />
            <ConnectionMetric
              label="Source Branch"
              value={project.branch || "main"}
              icon={<GitBranch className="w-4 h-4" />}
            />
            <ConnectionMetric
              label="Last Updated"
              value={formatDeploymentAge(project.updatedAt)}
              icon={<Server className="w-4 h-4" />}
            />
          </div>

          <div
            className="grid gap-6"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(300px, 100%), 1fr))",
            }}
          >
            <div className="grid gap-6 content-start">
              <div
                className="rounded-xl border overflow-hidden"
                style={{
                  borderColor: "var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
                }}
              >
                <div
                  style={{
                    padding: "18px 20px 14px",
                    borderBottom: "1px solid var(--dashboard-border-soft)",
                  }}
                >
                  <h3 className="type-body-strong m-0" style={{ fontSize: 15 }}>
                    Workspace Services
                  </h3>
                </div>
                <div className="grid gap-0">
                  {releases.map((service) => (
                    <div
                      key={service.id}
                      className="flex items-center justify-between flex-wrap gap-2"
                      style={{
                        padding: "12px 20px",
                        borderBottom: "1px solid var(--dashboard-border-soft)",
                      }}
                    >
                      <div className="flex flex-col min-w-0">
                        <span
                          className="text-sm font-bold"
                          style={{ color: "var(--dashboard-text)" }}
                        >
                          {service.name}
                        </span>
                        <span
                          className="text-xs"
                          style={{ color: "var(--dashboard-muted)" }}
                        >
                          {service.serviceType || "internal"} ·{" "}
                          {service.framework || "Ready"}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase whitespace-nowrap ${service.exposePublic ? "bg-primary/10 text-primary" : "bg-muted text-white"}`}
                      >
                        {service.exposePublic ? "Public" : "Internal"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <PublicEndpointsCard
                entries={publicEntries}
                copiedField={copiedField}
                onCopy={handleCopy}
                status={project.status}
              />
            </div>

            <div className="grid gap-4 content-start">
              <button
                onClick={() => setRedeployConfirmOpen(true)}
                disabled={redeploying}
                className="flex items-center justify-center gap-2.5 px-4 font-semibold disabled:opacity-50"
                style={{
                  height: 46,
                  borderRadius: "12px",
                  border: "none",
                  background:
                    "linear-gradient(135deg, var(--dashboard-accent) 0%, color-mix(in srgb, var(--dashboard-accent) 85%, #000 15%) 100%)",
                  color: "#ffffff",
                  fontSize: 14,
                  cursor: redeploying ? "wait" : "pointer",
                  boxShadow:
                    "0 2px 8px color-mix(in srgb, var(--dashboard-accent) 25%, transparent)",
                  transition: "transform 200ms ease, box-shadow 200ms ease",
                }}
              >
                <Rocket className="w-4 h-4" />
                {redeploying ? "Redeploying..." : "Redeploy"}
              </button>
              <button
                onClick={() => handleMicroserviceRollbackClick()}
                className="flex items-center justify-center gap-2.5 px-4 font-medium"
                style={{
                  height: 46,
                  borderRadius: "12px",
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
                  color: "var(--dashboard-text)",
                  fontSize: 14,
                  cursor: "pointer",
                  transition: "border-color 180ms ease, background 180ms ease",
                }}
              >
                <RotateCcw className="w-4 h-4" />
                Rollback
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "versions" && (
        <div
          className="rounded-xl border overflow-hidden"
          style={{
            borderColor: "var(--dashboard-border)",
            background:
              "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
          }}
        >
          <div
            className="flex items-center justify-between gap-4 flex-wrap"
            style={{
              padding: "18px 20px 14px",
              borderBottom: "1px solid var(--dashboard-border-soft)",
            }}
          >
            <h3 className="type-body-strong m-0" style={{ fontSize: 15 }}>
              Saved Rollback Targets
            </h3>
          </div>
          <div className="grid gap-4 py-1" style={{ padding: "16px 20px" }}>
            <div className="grid gap-2">
              <p className="text-sm font-medium text-foreground">
                Saved rollback targets
              </p>
              <p className="text-muted-foreground text-sm">
                Rollback restores the previously saved service image tags in
                GitOps and lets ArgoCD sync them back into the cluster.
              </p>
            </div>

            {project.rollbackOptions.length ? (
              <div className="grid gap-3">
                {project.rollbackOptions.map((option) => (
                  <button
                    key={option.snapshotId}
                    type="button"
                    onClick={() =>
                      handleMicroserviceRollbackClick(option.snapshotId)
                    }
                    className="grid gap-2 rounded-lg border border-(--dashboard-border) bg-panel-soft/50 text-left transition-colors hover:bg-primary/10"
                    style={{
                      padding: "14px 16px",
                      cursor: "pointer",
                    }}
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <span className="text-sm font-semibold">
                        {formatDetailedDeploymentTimestamp(option.createdAt)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {option.serviceVersions.length} services
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {option.serviceVersions.map((service) => (
                        <span
                          key={`${option.snapshotId}-${service.serviceName}`}
                          className="inline-flex items-center rounded-full border border-(--dashboard-border) px-2.5 py-1 text-xs"
                        >
                          {service.serviceName}
                          {service.imageTag ? ` · ${service.imageTag}` : ""}
                        </span>
                      ))}
                    </div>
                    <div className="flex justify-end">
                      <span className="text-xs font-medium text-primary">
                        Choose this version
                      </span>
                    </div>
                  </button>
                ))}
                <div className="flex justify-start">
                  <button
                    type="button"
                    onClick={() => handleMicroserviceRollbackClick()}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-white hover:opacity-90 transition-opacity font-medium"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Choose rollback target
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm py-2">
                {project.rollbackUnavailableReason ||
                  "No previous stable microservice deployment is available to roll back to."}
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === "architecture" && (
        <MicroserviceCanvasPageContent
          embedded
          initialProject={project}
          projectIdOverride={projectId}
        />
      )}

      {activeTab === "webhook" && (
        <div style={{ width: "100%" }}>
          <MicroserviceWebhookSettingsCard
            key={[
              projectId,
              webhook?.autoDeployTrigger || "BRANCH",
              webhook?.branch || project.branch || "main",
              webhook?.releaseTagPattern || "",
              webhook?.releaseTriggerMode || "BOTH",
              String(webhook?.autoDeployEnabled ?? project.autoDeployEnabled),
            ].join(":")}
            projectId={projectId}
            projectName={project.name}
            webhook={webhook}
            autoDeployEnabled={project.autoDeployEnabled}
            autoDeployBranch={project.branch || "main"}
            onRefresh={fetchWebhook}
          />
        </div>
      )}

      {activeTab === "domains" && (
        <ProjectDomainsSection
          projectId={projectId}
          databaseDeployments={[]}
          monolithDetail={null}
          microserviceProject={project}
        />
      )}

      {activeTab === "benchmark" && (
        <MonolithBenchmarkView projectId={projectId} />
      )}

      {activeTab === "settings" && (
        <ProjectSettingsSection
          projectId={projectId}
          projectName={project.name}
          databaseDeployments={[]}
          monolithDetail={null}
          microserviceProject={project}
        />
      )}

      {removalModalOpen && (
        <ProjectRemovalConfirmModal
          open={true}
          projectName={project.name}
          description="This will remove the application from your workspace and stop all running instances."
          loading={removingProject}
          protectFromDelete={project.protectFromDelete}
          onCancel={() => setRemovalModalOpen(false)}
          onConfirm={handleRemoveProject}
        />
      )}

      <MicroserviceRedeployConfirmModal
        open={redeployConfirmOpen}
        projectName={project.name}
        namespace={project.workspaceNamespace ?? null}
        loading={redeploying}
        onCancel={() => {
          if (!redeploying) {
            setRedeployConfirmOpen(false);
          }
        }}
        onConfirm={() => {
          setRedeployConfirmOpen(false);
          void handleRedeploy();
        }}
      />

      <MicroserviceRollbackModal
        open={rollbackModalOpen}
        projectName={project.name}
        options={project.rollbackOptions || []}
        selectedSnapshotId={selectedRollbackSnapshotId}
        loading={rollbacking}
        onSelect={setSelectedRollbackSnapshotId}
        onCancel={() => {
          if (!rollbacking) {
            setRollbackModalOpen(false);
          }
        }}
        onConfirm={() => {
          void handleMicroserviceRollbackConfirm();
        }}
      />
    </div>
  );
}
