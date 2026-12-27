"use client";

import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  BackgroundVariant,
  MarkerType,
  MiniMap,
  ReactFlow,
  type Connection,
  type EdgeMouseHandler,
  type NodeMouseHandler,
  type NodeTypes,
  type OnEdgesChange,
  type OnNodesChange,
  type OnSelectionChangeFunc,
  type ReactFlowInstance,
} from "@xyflow/react";
import { ArrowLeft, LoaderCircle, ScanLine, Workflow } from "lucide-react";
import { ServiceCanvasNode } from "@/components/projects/canvas/ServiceCanvasNode";
import { CanvasAddServicesDialog } from "@/components/projects/microservice-canvas/CanvasAddServicesDialog";
import { CanvasEmptyState } from "@/components/projects/microservice-canvas/CanvasEmptyState";
import { CanvasInspector } from "@/components/projects/microservice-canvas/CanvasInspector";
import { CanvasPalette } from "@/components/projects/microservice-canvas/CanvasPalette";
import { CanvasToolbar } from "@/components/projects/microservice-canvas/CanvasToolbar";
import { CanvasWorkspaceHeader } from "@/components/projects/microservice-canvas/CanvasWorkspaceHeader";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import {
  buildLayerBFallbackRelationships,
  collectUnresolvedLocalhostWarnings,
  type UnresolvedLocalhostWarning,
} from "@/lib/microservice-config-scanner";
import { authClient } from "@/lib/auth-client";
import { fetchLiveApplicationProjectDetail } from "@/lib/live-project-client";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  selectProjectSetupTargetClusterId,
  selectProjectSetupTargetClusterName,
} from "@/store/selectors/project-setup-selectors";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  filterCanvasLayoutByServices,
  getCanvasEdgeId,
  getCanvasNodeId,
  getImportedServiceKey,
  normalizeStoredCanvasLayout,
} from "@/lib/project-canvas-identity";
import {
  emptyProjectCanvasDraftStorage,
  emptyProjectCanvasLayoutStorage,
  loadProjectCanvasDraftStorage,
  loadProjectCanvasLayoutStorage,
  saveProjectCanvasDraftStorage,
  saveProjectCanvasLayoutStorage,
} from "@/lib/project-canvas-storage";
import {
  getRelationshipLabel,
  normalizeRelationshipKind,
  resolveRelationshipEnvName,
  resolveRelationshipEnvNamesForService,
  suggestRelationshipKind,
} from "@/lib/microservice-relationships";
import {
  selectProjectCanvasBranch,
  selectProjectCanvasProjectName,
  selectProjectCanvasRepoFullName,
  selectProjectCanvasRepositories,
  selectProjectCanvasRepoUrl,
  selectProjectCanvasScannedAt,
  selectProjectCanvasServices,
  selectProjectCanvasUserId,
} from "@/store/selectors/project-canvas-selectors";
import {
  appendProjectCanvasServices,
  resetProjectCanvasState,
  setProjectCanvasImportResult,
  setProjectCanvasDraft,
} from "@/store/slices/project-canvas-slice";
import type {
  CanvasImportResponse,
  CanvasDeployPayload,
  CanvasDeployResponse,
  CanvasEnvVar,
  CanvasFlowEdge,
  CanvasFlowNode,
  CanvasImportMode,
  CanvasImportedService,
  CanvasRelationship,
  CanvasSelectedRepository,
  ServiceCanvasNodeData,
} from "@/types/project-canvas";
import type { LiveMicroserviceProjectRecord, LiveMicroserviceProjectServiceRecord } from "@/types/live-project";
import "@xyflow/react/dist/style.css";
import { parsePositiveInteger, resolveJenkinsJobName } from "@/lib/monolith-deployment";
import { storeMicroserviceJenkinsContext } from "@/lib/microservice-jenkins-context";
import { RouteLoader } from "../loading/RouteLoader";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

const dragTransferType = "application/a8s-canvas-service";

const nodeTypes: NodeTypes = {
  serviceCard: ServiceCanvasNode,
};

type EnvTemplate = {
  helper: string;
  name: string;
  value: string;
};

function createSummary(service: Pick<ServiceCanvasNodeData, "framework" | "path" | "serviceType">) {
  return `${service.serviceType} · ${service.framework}`;
}

function createNodePosition(index: number) {
  return {
    x: 380 + (index % 3) * 360,
    y: 140 + Math.floor(index / 3) * 210,
  };
}

function layoutNodesByArchitectureRole(nodes: CanvasFlowNode[]): CanvasFlowNode[] {
  if (nodes.length === 0) return nodes;

  const infraNodes: CanvasFlowNode[] = [];
  const gatewayNodes: CanvasFlowNode[] = [];
  const backendNodes: CanvasFlowNode[] = [];

  for (const node of nodes) {
    const name = node.data.name.toLowerCase();
    const type = node.data.serviceType.toLowerCase();
    if (
      type === "registry"
      || type === "auth"
      || name.includes("eureka")
      || name.includes("discovery")
      || name.includes("config")
      || name.includes("iam")
      || name.includes("keycloak")
    ) {
      infraNodes.push(node);
    } else if (type === "gateway" || type === "frontend" || name.includes("gateway") || name.includes("bff")) {
      gatewayNodes.push(node);
    } else {
      backendNodes.push(node);
    }
  }

  const gapY = 200;
  const gapX = 380;
  const positioned = new Map<string, { x: number; y: number }>();

  // Column 1: Infrastructure (Discovery, Config, IAM)
  infraNodes.forEach((node, idx) => {
    positioned.set(node.id, { x: 80, y: 120 + idx * gapY });
  });

  // Column 2: Gateways / BFFs / Frontends
  const gatewayX = infraNodes.length > 0 ? 500 : 80;
  gatewayNodes.forEach((node, idx) => {
    positioned.set(node.id, { x: gatewayX, y: 120 + idx * gapY });
  });

  // Column 3+: Backend Services in a balanced multi-column grid
  const backendStartX = gatewayNodes.length > 0 ? gatewayX + gapX : infraNodes.length > 0 ? 500 : 80;
  const backendCols = backendNodes.length > 12 ? 3 : backendNodes.length > 4 ? 2 : 1;
  backendNodes.forEach((node, idx) => {
    const col = idx % backendCols;
    const row = Math.floor(idx / backendCols);
    positioned.set(node.id, {
      x: backendStartX + col * gapX,
      y: 120 + row * gapY,
    });
  });

  return nodes.map((node) => ({
    ...node,
    position: positioned.get(node.id) ?? node.position,
  }));
}

function createEmptyEnvVar(): CanvasEnvVar {
  return {
    id: crypto.randomUUID(),
    name: "",
    value: "",
    secret: false,
  };
}

function ensureCanvasEnvVarIds(
  serviceName: string,
  env: CanvasEnvVar[],
): CanvasEnvVar[] {
  return env.map((entry, index) => ({
    ...entry,
    id:
      typeof entry.id === "string" && entry.id.trim().length > 0
        ? entry.id
        : `env-${serviceName || "service"}-${index}-${Math.random().toString(36).slice(2, 8)}`,
  }));
}

function ensureCanvasRelationshipIds(
  serviceName: string,
  relationships: CanvasRelationship[],
): CanvasRelationship[] {
  return relationships.map((entry, index) => ({
    ...entry,
    id:
      typeof entry.id === "string" && entry.id.trim().length > 0
        ? entry.id
        : `rel-${serviceName || "service"}-${index}-${Math.random().toString(36).slice(2, 8)}`,
  }));
}

function parseCanvasEnvFile(fileContents: string) {
  const importedEntries: Array<{ name: string; value: string; secret: boolean }> = [];

  for (const rawLine of fileContents.split(/\r?\n/)) {
    const trimmedLine = rawLine.trim();
    if (!trimmedLine || trimmedLine.startsWith("#")) {
      continue;
    }

    const normalizedLine = trimmedLine.startsWith("export ")
      ? trimmedLine.slice("export ".length).trim()
      : trimmedLine;
    const separatorIndex = normalizedLine.indexOf("=");

    if (separatorIndex <= 0) {
      continue;
    }

    const name = normalizedLine.slice(0, separatorIndex).trim();
    if (!name) {
      continue;
    }

    let value = normalizedLine.slice(separatorIndex + 1).trim();
    if (
      value.length >= 2
      && ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }

    const normalizedName = name.toLowerCase();
    const secret = normalizedName.includes("secret")
      || normalizedName.includes("password")
      || normalizedName.includes("token")
      || normalizedName.includes("apikey")
      || normalizedName.includes("api_key")
      || normalizedName.endsWith("_key")
      || normalizedName.includes("privatekey")
      || normalizedName.includes("private_key");

    importedEntries.push({ name, value, secret });
  }

  return importedEntries;
}

function dedupeImportedServices(services: CanvasImportedService[]) {
  const latestByKey = new Map<string, CanvasImportedService>();
  const keyOrder: string[] = [];

  for (const service of services) {
    const key = getImportedServiceKey(service);
    if (!latestByKey.has(key)) {
      keyOrder.push(key);
    }
    latestByKey.set(key, service);
  }

  return normalizeImportedServicesForCanvas(
    keyOrder
    .map((key) => latestByKey.get(key))
    .filter((service): service is CanvasImportedService => Boolean(service)),
  );
}

function dedupeSelectedRepositories(repositories: CanvasSelectedRepository[]) {
  const seenKeys = new Set<string>();
  const dedupedRepositories: CanvasSelectedRepository[] = [];

  for (const repository of repositories) {
    const key = `${repository.provider}:${repository.id ?? repository.fullName}`;
    if (seenKeys.has(key)) {
      continue;
    }

    seenKeys.add(key);
    dedupedRepositories.push(repository);
  }

  return dedupedRepositories;
}

function buildCanvasFlowEdge(
  sourceId: string,
  targetId: string,
  kind: string,
): CanvasFlowEdge {
  return {
    id: getCanvasEdgeId(sourceId, targetId),
    source: sourceId,
    target: targetId,
    type: "smoothstep",
    animated: true,
    label: getRelationshipLabel(kind),
    data: {
      kind,
    },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: "var(--dashboard-accent)",
    },
    style: {
      stroke: "var(--dashboard-accent)",
      strokeWidth: 2,
    },
    labelStyle: {
      fill: "var(--dashboard-muted-strong)",
      fontSize: 11,
      fontWeight: 600,
    },
    labelBgStyle: {
      fill: "var(--dashboard-panel)",
      stroke: "var(--dashboard-border)",
    },
  };
}

function mergeAutoDetectedEdges(
  nextNodes: CanvasFlowNode[],
  currentEdges: CanvasFlowEdge[],
): CanvasFlowEdge[] {
  const nextEdges = [...currentEdges];
  const nodeByName = new Map(nextNodes.map((n) => [n.data.name, n]));

  const pushEdgeIfMissing = (sourceId: string, targetId: string, kind: string) => {
    if (sourceId === targetId) return;
    if (nextEdges.some((e) => e.source === sourceId && e.target === targetId)) return;
    nextEdges.push(buildCanvasFlowEdge(sourceId, targetId, kind));
  };

  // Layer A: apply relationships & dependsOn discovered by config/manifest scan
  for (const node of nextNodes) {
    for (const rel of node.data.relationships || []) {
      const targetNode = nodeByName.get(rel.value);
      if (targetNode) {
        pushEdgeIfMissing(node.id, targetNode.id, rel.name || "depends_on");
      }
    }
    for (const depName of node.data.dependsOn || []) {
      const targetNode = nodeByName.get(depName);
      if (targetNode) {
        pushEdgeIfMissing(node.id, targetNode.id, "depends_on");
      }
    }
  }

  // Layer B: role & port fallback when discovery/config/gateway nodes are present
  for (const suggestion of buildLayerBFallbackRelationships(nextNodes, nextEdges)) {
    pushEdgeIfMissing(suggestion.sourceId, suggestion.targetId, suggestion.kind);
  }

  return nextEdges;
}

function toNode(
  service: CanvasImportedService,
  index: number,
  position = createNodePosition(index),
): CanvasFlowNode {
  const nodeId = getCanvasNodeId(service);

  return {
    id: nodeId,
    type: "serviceCard",
    position,
    data: {
      ...service,
      env: ensureCanvasEnvVarIds(service.name, service.env ?? []).map((entry) => ({
        ...entry,
      })),
      relationships: ensureCanvasRelationshipIds(
        service.name,
        service.relationships ?? [],
      ).map((entry) => ({
        ...entry,
      })),
      dependsOn: [...(service.dependsOn ?? [])],
      id: getImportedServiceKey(service),
      name: service.name,
      exposePublic: Boolean(service.exposePublic),
      primaryPublic: Boolean(service.primaryPublic),
      summary: createSummary(service),
    },
  };
}

function getServiceTypePriority(serviceType: string) {
  const normalizedServiceType = serviceType.trim().toLowerCase();
  if (normalizedServiceType === "gateway") {
    return 0;
  }
  if (normalizedServiceType === "frontend") {
    return 1;
  }
  return 2;
}

function normalizeImportedServicesForCanvas(services: CanvasImportedService[]) {
  const normalizedServices = services.map((service) => {
    const normalizedServiceType = service.serviceType.trim().toLowerCase();
    const defaultPublic =
      normalizedServiceType === "gateway" || normalizedServiceType === "frontend";
    const exposePublic = defaultPublic || Boolean(service.exposePublic);

    return {
      ...service,
      env: ensureCanvasEnvVarIds(service.name, service.env ?? []),
      relationships: ensureCanvasRelationshipIds(
        service.name,
        service.relationships ?? [],
      ),
      exposePublic,
      primaryPublic: exposePublic && Boolean(service.primaryPublic),
    };
  });

  const existingPrimaryIndex = normalizedServices.findIndex(
    (service) => service.exposePublic && service.primaryPublic,
  );

  if (existingPrimaryIndex >= 0) {
    return normalizedServices.map((service, index) => ({
      ...service,
      primaryPublic: index === existingPrimaryIndex ? service.exposePublic : false,
    }));
  }

  const fallbackPrimaryService = normalizedServices
    .filter((service) => service.exposePublic)
    .sort((left, right) =>
      getServiceTypePriority(left.serviceType) -
      getServiceTypePriority(right.serviceType),
    )[0];

  if (!fallbackPrimaryService) {
    return normalizedServices;
  }

  return normalizedServices.map((service) => ({
    ...service,
    primaryPublic:
      service.id === fallbackPrimaryService.id && Boolean(service.exposePublic),
  }));
}

function normalizeRestoredCanvasNodes(
  nodes: CanvasFlowNode[],
  services: CanvasImportedService[],
) {
  const serviceByNodeId = new Map(
    services.map((service) => [getCanvasNodeId(service), service]),
  );

  return normalizeNodesForDeploy(
    nodes.map((node) => {
      const normalizedService = serviceByNodeId.get(node.id);
      if (!normalizedService) {
        return node;
      }

      return {
        ...node,
        data: {
          ...node.data,
          env: normalizedService.env.map((entry) => ({ ...entry })),
          relationships: normalizedService.relationships.map((entry) => ({
            ...entry,
          })),
          dependsOn: [...normalizedService.dependsOn],
          path: normalizedService.path,
          manifest: normalizedService.manifest,
          repoProvider: normalizedService.repoProvider,
          repoUrl: normalizedService.repoUrl,
          repoFullName: normalizedService.repoFullName,
          branch: normalizedService.branch,
          appPort: normalizedService.appPort,
          repoCredentialsId: normalizedService.repoCredentialsId,
          runtimeConfigFile: normalizedService.runtimeConfigFile
            ? { ...normalizedService.runtimeConfigFile }
            : null,
          exposePublic: normalizedService.exposePublic,
          primaryPublic: normalizedService.primaryPublic,
          serviceType: normalizedService.serviceType,
          framework: normalizedService.framework,
          hasDockerfile: normalizedService.hasDockerfile,
          dockerfilePath: normalizedService.dockerfilePath,
          serviceModule: normalizedService.serviceModule,
          summary: createSummary({
            framework: normalizedService.framework,
            path: normalizedService.path,
            serviceType: normalizedService.serviceType,
          }),
        },
      };
    }),
  );
}

function normalizeNodesForDeploy(nodes: CanvasFlowNode[]) {
  const normalizedNodes = nodes.map((node) => {
    const normalizedServiceType = node.data.serviceType.trim().toLowerCase();
    const defaultPublic =
      normalizedServiceType === "gateway" || normalizedServiceType === "frontend";
    const exposePublic = defaultPublic || Boolean(node.data.exposePublic);

    return {
      ...node,
      data: {
        ...node.data,
        exposePublic,
        primaryPublic: exposePublic && Boolean(node.data.primaryPublic),
      },
    };
  });

  const existingPrimaryIndex = normalizedNodes.findIndex(
    (node) => node.data.exposePublic && node.data.primaryPublic,
  );

  if (existingPrimaryIndex >= 0) {
    return normalizedNodes.map((node, index) => ({
      ...node,
      data: {
        ...node.data,
        primaryPublic:
          index === existingPrimaryIndex
            ? Boolean(node.data.exposePublic)
            : false,
      },
    }));
  }

  const fallbackPrimaryNode = normalizedNodes
    .filter((node) => node.data.exposePublic)
    .sort((left, right) =>
      getServiceTypePriority(left.data.serviceType) -
      getServiceTypePriority(right.data.serviceType),
    )[0];

  if (!fallbackPrimaryNode) {
    return normalizedNodes;
  }

  return normalizedNodes.map((node) => ({
    ...node,
    data: {
      ...node.data,
      primaryPublic:
        node.id === fallbackPrimaryNode.id && Boolean(node.data.exposePublic),
    },
  }));
}

function buildDeployPayload({
  projectId,
  branch,
  edges,
  nodes,
  projectName,
  userId,
  targetClusterId,
  targetClusterName,
  enableCodeQualityScan,
  enableSecurityReport,
}: {
  projectId?: string | null;
  branch: string;
  edges: CanvasFlowEdge[];
  nodes: CanvasFlowNode[];
  projectName: string;
  userId: string;
  targetClusterId?: string | null;
  targetClusterName?: string | null;
  enableCodeQualityScan?: boolean;
  enableSecurityReport?: boolean;
}): CanvasDeployPayload {
  const normalizedNodes = normalizeNodesForDeploy(nodes);
  const nodeById = new Map(normalizedNodes.map((node) => [node.id, node]));

  return {
    projectId: projectId?.trim() || undefined,
    userId: userId.trim(),
    projectName: projectName.trim(),
    branch: branch.trim() || "main",
    targetClusterId: targetClusterId?.trim() || undefined,
    targetClusterName: targetClusterId?.trim()
      ? targetClusterId.trim().startsWith("cluster-")
        ? targetClusterId.trim()
        : `cluster-${targetClusterId.trim()}`
      : targetClusterName?.trim() || undefined,
    enableCodeQualityScan: Boolean(enableCodeQualityScan),
    enableSecurityReport: enableSecurityReport ?? true,
    services: normalizedNodes.map((node) => {
      const outgoingEdges = edges.filter((edge) => edge.source === node.id);

      return {
        name: node.data.name.trim(),
        repoProvider: node.data.repoProvider.trim() || "github",
        repoUrl: node.data.repoUrl.trim(),
        repoFullName: node.data.repoFullName.trim(),
        serviceModule: node.data.serviceModule?.trim() || undefined,
        path: node.data.path.trim() || undefined,
        manifest: node.data.manifest.trim() || undefined,
        branch: node.data.branch.trim() || branch.trim() || "main",
        appPort: node.data.appPort,
        serviceType: node.data.serviceType.trim() || "internal",
        framework: node.data.framework.trim(),
        exposePublic: Boolean(node.data.exposePublic),
        primaryPublic: Boolean(node.data.exposePublic) && Boolean(node.data.primaryPublic),
        repoCredentialsId: node.data.repoCredentialsId.trim() || undefined,
        canvasPositionX: node.position.x,
        canvasPositionY: node.position.y,
        env: node.data.env
          .filter((entry) => entry.name.trim().length > 0)
          .map((entry) => ({
            name: entry.name.trim(),
            value: entry.value,
            secret: Boolean(entry.secret),
          })),
        relationships: outgoingEdges
          .flatMap((edge) => {
            const targetNode = nodeById.get(edge.target);
            if (!targetNode) {
              return [];
            }

            const relationshipName = edge.data?.kind?.trim() || "depends_on";
            const envNames = resolveRelationshipEnvNamesForService(
              relationshipName,
              node.data,
              targetNode.data,
            );
            if (!envNames.length) {
              const envName = resolveRelationshipEnvName(relationshipName);
              return envName
                ? [
                    {
                      name: envName,
                      value: targetNode.data.name,
                    },
                  ]
                : [];
            }

            return envNames.map((envName) => ({
              name: envName,
              value: targetNode.data.name,
            }));
          }),
        dependsOn: outgoingEdges
          .map((edge) => nodeById.get(edge.target)?.data.name || null)
          .filter((value): value is string => Boolean(value)),
      };
    }),
  };
}

function validateDeployNodes(nodes: CanvasFlowNode[]) {
  for (const node of normalizeNodesForDeploy(nodes)) {
    const serviceName = node.data.name.trim() || "Unnamed service";

    if (!node.data.name.trim()) {
      return "Each service needs a name before deployment.";
    }

    if (!node.data.repoUrl.trim()) {
      return `Add a repository URL for ${serviceName} before deploying.`;
    }

    if (!node.data.repoFullName.trim()) {
      return `Add a repository name for ${serviceName} before deploying.`;
    }

    if (!Number.isFinite(node.data.appPort) || node.data.appPort <= 0) {
      return `Set a valid port for ${serviceName} before deploying.`;
    }

    const invalidEnvEntry = node.data.env.find((entry) => entry.name.trim().length === 0 && entry.value.trim().length > 0);
    if (invalidEnvEntry) {
      return `Finish the environment variable names for ${serviceName} before deploying.`;
    }
  }

  return null;
}

function toCanvasRepositoryFromLiveService(
  service: LiveMicroserviceProjectServiceRecord,
): CanvasSelectedRepository {
  const fullName = service.repoFullName?.trim() || service.name;
  const htmlUrl = service.repoUrl?.trim() || "";

  return {
    provider:
      service.repoProvider?.trim().toLowerCase() === "gitlab"
        ? "gitlab"
        : "github",
    id: null,
    name: fullName.split("/").pop() || fullName,
    fullName,
    htmlUrl,
    defaultBranch: service.branch?.trim() || "main",
    privateRepo: Boolean(service.repoCredentialsId),
  };
}

function matchesRestoredRelationshipTarget(
  relationshipValue: string | null | undefined,
  targetService: CanvasImportedService,
  dependencyName: string,
) {
  const normalizedValue = (relationshipValue || "").trim().toLowerCase();
  if (!normalizedValue) {
    return false;
  }

  const dependencyToken = dependencyName.trim().toLowerCase();
  const targetName = targetService.name.trim().toLowerCase();
  const compactTargetName = targetName.replace(/-/g, "");
  const underscoreTargetName = targetName.replace(/-/g, "_");

  return (
    normalizedValue === dependencyToken
    || normalizedValue === targetName
    || normalizedValue.includes(targetName)
    || normalizedValue.includes(compactTargetName)
    || normalizedValue.includes(underscoreTargetName)
  );
}

function resolveRestoredRelationshipKind(
  sourceService: CanvasImportedService,
  targetService: CanvasImportedService,
  dependencyName: string,
) {
  const normalizedRelationships = sourceService.relationships
    .map((relationship) => ({
      ...relationship,
      kind: normalizeRelationshipKind(relationship.name),
    }))
    .filter((relationship) => relationship.kind !== "depends_on");

  const directMatch = normalizedRelationships.find((relationship) =>
    matchesRestoredRelationshipTarget(relationship.value, targetService, dependencyName),
  );
  if (directMatch) {
    return directMatch.kind;
  }

  const suggestedKind = normalizeRelationshipKind(
    suggestRelationshipKind(sourceService, targetService),
  );
  if (
    suggestedKind !== "depends_on"
    && normalizedRelationships.some((relationship) => relationship.kind === suggestedKind)
  ) {
    return suggestedKind;
  }

  return "depends_on";
}

function toCanvasImportedServiceFromLiveService(
  service: LiveMicroserviceProjectServiceRecord,
): CanvasImportedService {
  return {
    id: service.id,
    name: service.name,
    serviceModule: undefined,
    hasDockerfile: false,
    dockerfilePath: "",
    path: service.path?.trim() || service.name,
    manifest: service.manifest?.trim() || "",
    repoProvider: service.repoProvider?.trim() || "github",
    repoUrl: service.repoUrl?.trim() || "",
    repoFullName: service.repoFullName?.trim() || "",
    branch: service.branch?.trim() || "main",
    serviceType: service.serviceType?.trim() || "internal",
    framework: service.framework?.trim() || "",
    appPort: service.appPort && service.appPort > 0 ? service.appPort : 8080,
    exposePublic: service.exposePublic,
    primaryPublic: service.primaryPublic,
    repoCredentialsId: service.repoCredentialsId?.trim() || "",
    runtimeConfigFile: null,
    env: service.env.map((entry) => ({
      id: crypto.randomUUID(),
      name: entry.name,
      value: entry.value || "",
      secret: Boolean(entry.secret),
    })),
    relationships: service.relationships.map((entry) => ({
      id: crypto.randomUUID(),
      name: entry.name,
      value: entry.value || "",
    })),
    dependsOn: [...service.dependsOn],
  };
}

function buildCanvasWorkspaceFromLiveProject(project: LiveMicroserviceProjectRecord): {
  draft: typeof emptyProjectCanvasDraftStorage;
  nodes: CanvasFlowNode[];
  edges: CanvasFlowEdge[];
} {
  const repositories = dedupeSelectedRepositories(
    project.services.map((service) => toCanvasRepositoryFromLiveService(service)),
  );
  const services = dedupeImportedServices(
    project.services.map((service) => toCanvasImportedServiceFromLiveService(service)),
  );
  const serviceByName = new Map(services.map((service) => [service.name, service]));
  const nodes = normalizeNodesForDeploy(
    services.map((service, index) =>
      toNode(
        service,
        index,
        (() => {
          const matchingService = project.services.find((item) => item.name === service.name);
          if (
            matchingService
            && typeof matchingService.canvasPositionX === "number"
            && Number.isFinite(matchingService.canvasPositionX)
            && typeof matchingService.canvasPositionY === "number"
            && Number.isFinite(matchingService.canvasPositionY)
          ) {
            return {
              x: matchingService.canvasPositionX,
              y: matchingService.canvasPositionY,
            };
          }

          return createNodePosition(index);
        })(),
      ),
    ),
  );
  const edges = project.services.flatMap((service) => {
    const sourceService = serviceByName.get(service.name);
    if (!sourceService) {
      return [];
    }

    return service.dependsOn.flatMap((dependencyName) => {
      const targetService = serviceByName.get(dependencyName);
      if (!targetService) {
        return [];
      }

      const relationshipKind = resolveRestoredRelationshipKind(
        sourceService,
        targetService,
        dependencyName,
      );

      return [{
        id: getCanvasEdgeId(getCanvasNodeId(sourceService), getCanvasNodeId(targetService)),
        source: getCanvasNodeId(sourceService),
        target: getCanvasNodeId(targetService),
        type: "smoothstep",
        animated: true,
        label: getRelationshipLabel(relationshipKind),
        data: {
          kind: relationshipKind,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: "var(--dashboard-accent)",
        },
        style: {
          stroke: "var(--dashboard-accent)",
          strokeWidth: 2,
        },
        labelStyle: {
          fill: "var(--dashboard-muted-strong)",
          fontSize: 14,
          fontWeight: 600,
        },
        labelBgStyle: {
          fill: "var(--dashboard-panel)",
          stroke: "var(--dashboard-border)",
        },
      } satisfies CanvasFlowEdge];
    });
  });

  const primaryRepository = repositories[0] ?? null;

  const importMode: CanvasImportMode =
    repositories.length > 1 ? "multi-repo" : "mono-repo";

  return {
    draft: {
      importMode,
      repositories,
      branch: project.branch?.trim() || primaryRepository?.defaultBranch || "main",
      projectName: project.name,
      repoFullName: primaryRepository?.fullName || "",
      repoUrl: primaryRepository?.htmlUrl || "",
      scannedAt: Date.now(),
      services,
      userId: "",
    },
    nodes,
    edges,
  };
}

type MicroserviceCanvasPageContentProps = {
  embedded?: boolean;
  initialProject?: LiveMicroserviceProjectRecord | null;
  projectIdOverride?: string | null;
};

export function MicroserviceCanvasPageContent({
  embedded = false,
  initialProject = null,
  projectIdOverride = null,
}: MicroserviceCanvasPageContentProps = {}) {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const viewportWidth = useViewportWidth();
  const storedProjectName = useAppSelector(selectProjectCanvasProjectName);
  const storedUserId = useAppSelector(selectProjectCanvasUserId);
  const targetClusterId = useAppSelector(selectProjectSetupTargetClusterId);
  const targetClusterName = useAppSelector(selectProjectSetupTargetClusterName);
  const storedBranch = useAppSelector(selectProjectCanvasBranch);
  const storedRepoUrl = useAppSelector(selectProjectCanvasRepoUrl);
  const storedRepoFullName = useAppSelector(selectProjectCanvasRepoFullName);
  const storedRepositories = useAppSelector(selectProjectCanvasRepositories);
  const storedServices = useAppSelector(selectProjectCanvasServices);
  const scannedAt = useAppSelector(selectProjectCanvasScannedAt);
  const canvasViewportRef = useRef<HTMLDivElement | null>(null);
  const hasInitializedCanvasRef = useRef(false);
  const previousIsDesktopRef = useRef<boolean | null>(null);
  const [expandedPanel, setExpandedPanel] = useState<
    null | "canvas" | "palette" | "inspector"
  >(null);
  const isFullscreen = expandedPanel === "canvas";

  useEffect(() => {
    if (!expandedPanel) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpandedPanel(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expandedPanel]);
  const deployToastIdRef = useRef<string | number | null>(null);
  const editingProjectId =
    projectIdOverride?.trim() || searchParams.get("projectId")?.trim() || null;
  const prefetchedProject =
    initialProject && (!editingProjectId || initialProject.id === editingProjectId)
      ? initialProject
      : null;
  const [hydrated, setHydrated] = useState(false);
  const [loadingProjectCanvas, setLoadingProjectCanvas] = useState(
    Boolean(editingProjectId && !prefetchedProject),
  );
  const [persistedCanvasDraft, setPersistedCanvasDraft] = useState(emptyProjectCanvasDraftStorage);

  const [serviceSearch, setServiceSearch] = useState("");
  const [showDesktopPalette, setShowDesktopPalette] = useState(!embedded);
  const [showMobilePalette, setShowMobilePalette] = useState(false);
  const [showDesktopMiniMap, setShowDesktopMiniMap] = useState(true);
  const [showMobileMiniMap, setShowMobileMiniMap] = useState(false);
  const [isAddServicesOpen, setIsAddServicesOpen] = useState(false);
  const [isCanvasDropActive, setIsCanvasDropActive] = useState(false);
  const [deployStatus, setDeployStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [enableCodeQualityScan, setEnableCodeQualityScan] = useState(false);
  const [enableSecurityReport, setEnableSecurityReport] = useState(true);
  const checksStorageKey = `a8s:canvas-checks:${editingProjectId || "draft"}`;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(checksStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        enableCodeQualityScan?: unknown;
        enableSecurityReport?: unknown;
      };
      if (typeof parsed.enableCodeQualityScan === "boolean") {
        setEnableCodeQualityScan(parsed.enableCodeQualityScan);
      }
      if (typeof parsed.enableSecurityReport === "boolean") {
        setEnableSecurityReport(parsed.enableSecurityReport);
      }
    } catch {
      // ignore storage errors
    }
  }, [checksStorageKey]);

  const handleToggleCodeQualityScan = (next: boolean) => {
    setEnableCodeQualityScan(next);
    try {
      window.localStorage.setItem(
        checksStorageKey,
        JSON.stringify({
          enableCodeQualityScan: next,
          enableSecurityReport,
        }),
      );
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleSecurityReport = (next: boolean) => {
    setEnableSecurityReport(next);
    try {
      window.localStorage.setItem(
        checksStorageKey,
        JSON.stringify({
          enableCodeQualityScan,
          enableSecurityReport: next,
        }),
      );
    } catch {
      // ignore storage errors
    }
  };
  const [guardrailWarnings, setGuardrailWarnings] = useState<UnresolvedLocalhostWarning[]>([]);
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance<CanvasFlowNode, CanvasFlowEdge> | null>(null);
  const [nodes, setNodes] = useState<CanvasFlowNode[]>([]);
  const [edges, setEdges] = useState<CanvasFlowEdge[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [toolMode, setToolMode] = useState<"select" | "pan">("select");
  const [snapToGrid, setSnapToGrid] = useState(true);
  const deferredServiceSearch = useDeferredValue(serviceSearch);
  const isDesktop = viewportWidth >= 1280;

  useEffect(() => {
    const previousIsDesktop = previousIsDesktopRef.current;
    previousIsDesktopRef.current = isDesktop;

    if (!(previousIsDesktop === true && !isDesktop)) {
      return;
    }

    const closeMiniMapTimeout = window.setTimeout(() => {
      setShowMobileMiniMap(false);
    }, 0);

    return () => window.clearTimeout(closeMiniMapTimeout);
  }, [isDesktop]);

  useEffect(() => {
    if (hasInitializedCanvasRef.current) {
      return;
    }

    hasInitializedCanvasRef.current = true;
    if (editingProjectId) {
      if (prefetchedProject) {
        const workspaceState = buildCanvasWorkspaceFromLiveProject(prefetchedProject);

        dispatch(resetProjectCanvasState());
        dispatch(
          setProjectCanvasImportResult({
            importMode: workspaceState.draft.importMode,
            repositories: workspaceState.draft.repositories,
            branch: workspaceState.draft.branch,
            projectName: workspaceState.draft.projectName,
            repoFullName: workspaceState.draft.repoFullName,
            repoUrl: workspaceState.draft.repoUrl,
            services: workspaceState.draft.services,
            userId: session?.user?.id || "",
          }),
        );

        startTransition(() => {
          setPersistedCanvasDraft({
            ...workspaceState.draft,
            userId: session?.user?.id || "",
          });
          setNodes(workspaceState.nodes);
          setEdges(workspaceState.edges);
          setHydrated(true);
          setLoadingProjectCanvas(false);
        });
        return;
      }

      void (async () => {
        const result = await fetchLiveApplicationProjectDetail(editingProjectId);

        if (!result.ok || !result.data || result.data.kind !== "microservices") {
          toast.error(result.message || translateNow("Could not load the saved microservice canvas."));
          router.replace(`/project/${encodeURIComponent(editingProjectId)}`);
          setHydrated(true);
          setLoadingProjectCanvas(false);
          return;
        }

        const microserviceProject = result.data.project as LiveMicroserviceProjectRecord;
        const workspaceState = buildCanvasWorkspaceFromLiveProject(microserviceProject);

        dispatch(resetProjectCanvasState());
        dispatch(
          setProjectCanvasImportResult({
            importMode: workspaceState.draft.importMode,
            repositories: workspaceState.draft.repositories,
            branch: workspaceState.draft.branch,
            projectName: workspaceState.draft.projectName,
            repoFullName: workspaceState.draft.repoFullName,
            repoUrl: workspaceState.draft.repoUrl,
            services: workspaceState.draft.services,
            userId: session?.user?.id || "",
          }),
        );

        startTransition(() => {
          setPersistedCanvasDraft({
            ...workspaceState.draft,
            userId: session?.user?.id || "",
          });
          setNodes(workspaceState.nodes);
          setEdges(workspaceState.edges);
          setHydrated(true);
          setLoadingProjectCanvas(false);
        });
      })();
      return;
    }

    const nextDraft = embedded
      ? emptyProjectCanvasDraftStorage
      : loadProjectCanvasDraftStorage();
    const nextServices = dedupeImportedServices(
      storedServices.length > 0 ? storedServices : nextDraft.services,
    );
    const nextLayout = embedded
      ? emptyProjectCanvasLayoutStorage
      : filterCanvasLayoutByServices(
          normalizeStoredCanvasLayout(loadProjectCanvasLayoutStorage()),
          nextServices,
        );
    const nextNodes = normalizeRestoredCanvasNodes(nextLayout.nodes, nextServices);

    startTransition(() => {
      setPersistedCanvasDraft({
        ...nextDraft,
        services: nextServices,
      });
      setNodes(nextNodes);
      setEdges(nextLayout.edges);
      setHydrated(true);
    });
  }, [dispatch, editingProjectId, embedded, prefetchedProject, router, session?.user?.id, storedServices]);

  const resolvedUserId = session?.user?.id || storedUserId || persistedCanvasDraft.userId;
  const resolvedRepositories = useMemo(
    () => dedupeSelectedRepositories([...persistedCanvasDraft.repositories, ...storedRepositories]),
    [persistedCanvasDraft.repositories, storedRepositories],
  );
  const availableServices = useMemo(
    () => dedupeImportedServices([...persistedCanvasDraft.services, ...storedServices]),
    [persistedCanvasDraft.services, storedServices],
  );
  const filteredServices = useMemo(() => {
    const searchValue = deferredServiceSearch.trim().toLowerCase();
    if (!searchValue) {
      return availableServices;
    }

    return availableServices.filter((service) =>
      [service.name, service.framework, service.serviceType, service.path]
        .join(" ")
        .toLowerCase()
        .includes(searchValue),
    );
  }, [availableServices, deferredServiceSearch]);

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? nodes.find((node) => node.selected) ?? null,
    [nodes, selectedNodeId],
  );

  const selectedNodeIds = useMemo(
    () => nodes.filter((node) => node.selected).map((node) => node.id),
    [nodes],
  );

  const selectedEdge = useMemo(
    () => edges.find((edge) => edge.id === selectedEdgeId) ?? edges.find((edge) => edge.selected) ?? null,
    [edges, selectedEdgeId],
  );

  const selectedEdgeIds = useMemo(
    () => edges.filter((edge) => edge.selected).map((edge) => edge.id),
    [edges],
  );

  const selectedOutgoingEdges = useMemo(
    () => edges.filter((edge) => edge.source === selectedNode?.id),
    [edges, selectedNode],
  );

  const currentProjectName = embedded
    ? persistedCanvasDraft.projectName
    : (storedProjectName || persistedCanvasDraft.projectName);
  const currentBranch = embedded
    ? persistedCanvasDraft.branch
    : (storedBranch || persistedCanvasDraft.branch);
  const currentRepoFullName = embedded
    ? persistedCanvasDraft.repoFullName
    : (storedRepoFullName || persistedCanvasDraft.repoFullName);
  const currentRepoUrl = embedded
    ? persistedCanvasDraft.repoUrl
    : (storedRepoUrl || persistedCanvasDraft.repoUrl);
  const currentScannedAt = embedded
    ? persistedCanvasDraft.scannedAt
    : (scannedAt || persistedCanvasDraft.scannedAt);
  const hasSelection = Boolean(
    selectedNode
    || selectedEdge
    || selectedNodeIds.length > 0
    || selectedEdgeIds.length > 0,
  );
  const showPalette = isDesktop ? showDesktopPalette : showMobilePalette;
  const showMiniMap = isDesktop ? showDesktopMiniMap : showMobileMiniMap;
  const canDeploy =
    currentProjectName.trim().length > 0
    && resolvedUserId.trim().length > 0
    && nodes.length > 0
    && !sessionPending;
  const clearSelection = () => {
    setNodes((currentNodes) =>
      currentNodes.map((node) => (node.selected ? { ...node, selected: false } : node)),
    );
    setEdges((currentEdges) =>
      currentEdges.map((edge) => (edge.selected ? { ...edge, selected: false } : edge)),
    );
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  };

  const resolveCanvasPlacementPosition = () => {
    if (!(reactFlowInstance && canvasViewportRef.current)) {
      return createNodePosition(nodes.length);
    }

    const rect = canvasViewportRef.current.getBoundingClientRect();
    const rightInset = hasSelection && isDesktop ? 360 : 24;
    const usableWidth = Math.max(rect.width - rightInset - 48, 260);
    const screenX = rect.left + usableWidth / 2;
    const screenY = rect.top + rect.height / 2 - 60;

    return reactFlowInstance.screenToFlowPosition({
      x: screenX,
      y: screenY,
    });
  };

  const addServiceToCanvas = (
    service: CanvasImportedService,
    position?: {
      x: number;
      y: number;
    },
  ) => {
    const nextNodeId = getCanvasNodeId(service);
    const existingNode = nodes.find((node) => node.id === nextNodeId);
    if (existingNode) {
      setSelectedNodeId(existingNode.id);
      setSelectedEdgeId(null);
      reactFlowInstance?.fitView({
        duration: 360,
        nodes: [{ id: existingNode.id }],
        padding: 0.18,
      });
      return;
    }

    const nextNode = toNode(service, nodes.length, position || resolveCanvasPlacementPosition());
    const nextNodes = [...nodes, nextNode];
    setNodes(nextNodes);
    setEdges((currentEdges) => mergeAutoDetectedEdges(nextNodes, currentEdges));
    setSelectedNodeId(nextNode.id);
    setSelectedEdgeId(null);
    setShowMobilePalette(false);

    window.setTimeout(() => {
      reactFlowInstance?.fitView({
        duration: 320,
        nodes: [{ id: nextNode.id }],
        padding: 0.28,
      });
    }, 60);
  };

  const handleAddAllServices = () => {
    const existingNodeIds = new Set(nodes.map((node) => node.id));
    const missingServices = availableServices.filter(
      (service) => !existingNodeIds.has(getCanvasNodeId(service)),
    );

    if (missingServices.length === 0) {
      return;
    }

    const nextNodes = layoutNodesByArchitectureRole([
      ...nodes,
      ...missingServices.map((service, index) => toNode(service, nodes.length + index)),
    ]);
    setNodes(nextNodes);
    setEdges((currentEdges) => mergeAutoDetectedEdges(nextNodes, currentEdges));

    window.setTimeout(() => {
      reactFlowInstance?.fitView({
        padding: 0.22,
        duration: 420,
      });
    }, 60);
  };

  const onNodesChange: OnNodesChange<CanvasFlowNode> = (changes) => {
    setNodes((currentNodes) => applyNodeChanges(changes, currentNodes));
  };

  const onEdgesChange: OnEdgesChange<CanvasFlowEdge> = (changes) => {
    setEdges((currentEdges) => applyEdgeChanges(changes, currentEdges));
  };

  const handleSelectionChange: OnSelectionChangeFunc = ({ edges: selectedFlowEdges, nodes: selectedFlowNodes }) => {
    const nextSelectedNodeId = selectedFlowNodes[0]?.id ?? null;
    const nextSelectedEdgeId = nextSelectedNodeId ? null : selectedFlowEdges[0]?.id ?? null;

    setSelectedNodeId(nextSelectedNodeId);
    setSelectedEdgeId(nextSelectedEdgeId);
  };

  const handleConnect = (connection: Connection) => {
    if (!connection.source || !connection.target || connection.source === connection.target) {
      return;
    }

    const duplicateEdge = edges.some(
      (edge) => edge.source === connection.source && edge.target === connection.target,
    );
    if (duplicateEdge) {
      return;
    }

    setEdges((currentEdges) =>
      addEdge(
        {
          ...connection,
          ...(function () {
            const sourceNode = nodes.find((node) => node.id === connection.source);
            const targetNode = nodes.find((node) => node.id === connection.target);
            const kind = suggestRelationshipKind(sourceNode?.data, targetNode?.data);
            return {
              label: getRelationshipLabel(kind),
              data: {
                kind,
              },
            };
          })(),
          id: getCanvasEdgeId(connection.source, connection.target),
          type: "smoothstep",
          animated: true,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: "var(--dashboard-accent)",
          },
          style: {
            stroke: "var(--dashboard-accent)",
            strokeWidth: 2,
          },
          labelStyle: {
            fill: "var(--dashboard-muted-strong)",
            fontSize: 14,
            fontWeight: 600,
          },
          labelBgStyle: {
            fill: "var(--dashboard-panel)",
            stroke: "var(--dashboard-border)",
          },
        },
        currentEdges,
      ),
    );
  };

  const handleCanvasDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsCanvasDropActive(false);

    const serializedService = event.dataTransfer.getData(dragTransferType);
    if (!serializedService) {
      return;
    }

    const parsedService = JSON.parse(serializedService) as CanvasImportedService;
    const position = reactFlowInstance
      ? reactFlowInstance.screenToFlowPosition({
          x: event.clientX,
          y: event.clientY,
        })
      : createNodePosition(nodes.length);

    addServiceToCanvas(parsedService, position);
  };

  const handleCanvasDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsCanvasDropActive(true);
    event.dataTransfer.dropEffect = "move";
  };

  const handleCanvasDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer.types.includes(dragTransferType) || event.dataTransfer.types.includes("text/plain")) {
      setIsCanvasDropActive(true);
    }
  };

  const handleCanvasDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }

    setIsCanvasDropActive(false);
  };

  const handleNodeClick: NodeMouseHandler<CanvasFlowNode> = (_, node) => {
    setShowMobilePalette(false);
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
  };

  const handleEdgeClick: EdgeMouseHandler<CanvasFlowEdge> = (_, edge) => {
    setShowMobilePalette(false);
    setSelectedEdgeId(edge.id);
    setSelectedNodeId(null);
  };

  const updateSelectedNode = (updater: (node: CanvasFlowNode) => CanvasFlowNode) => {
    if (!selectedNode) {
      return;
    }

    setNodes((currentNodes) =>
      currentNodes.map((node) => (node.id === selectedNode.id ? updater(node) : node)),
    );
  };

  const handleInspectorFieldChange = (
    field: keyof Pick<
      ServiceCanvasNodeData,
      "name" | "serviceType" | "framework" | "branch" | "repoCredentialsId" | "repoUrl" | "repoFullName"
    >,
    value: string,
  ) => {
    updateSelectedNode((node) => {
      const nextValue = value;
      const nextServiceType = field === "serviceType" ? nextValue.trim().toLowerCase() : node.data.serviceType.trim().toLowerCase();
      const gatewaySelected = field === "serviceType" && nextServiceType === "gateway";
      const frontendSelected = field === "serviceType" && nextServiceType === "frontend";

      return {
        ...node,
        data: {
          ...node.data,
          [field]: nextValue,
          exposePublic: gatewaySelected ? true : frontendSelected ? true : node.data.exposePublic,
          primaryPublic: gatewaySelected ? true : node.data.primaryPublic,
          summary: createSummary({
            framework: field === "framework" ? nextValue : node.data.framework,
            path: node.data.path,
            serviceType: field === "serviceType" ? nextValue : node.data.serviceType,
          }),
        },
      };
    });
  };

  const handleExposureChange = (field: "exposePublic" | "primaryPublic", value: boolean) => {
    if (!selectedNode) {
      return;
    }

    setNodes((currentNodes) =>
      currentNodes.map((node) => {
        if (field === "primaryPublic" && value) {
          if (node.id === selectedNode.id) {
            return {
              ...node,
              data: {
                ...node.data,
                exposePublic: true,
                primaryPublic: true,
              },
            };
          }

          return {
            ...node,
            data: {
              ...node.data,
              primaryPublic: false,
            },
          };
        }

        if (node.id !== selectedNode.id) {
          return node;
        }

        if (field === "exposePublic") {
          return {
            ...node,
            data: {
              ...node.data,
              exposePublic: value,
              primaryPublic: value ? node.data.primaryPublic : false,
            },
          };
        }

        return {
          ...node,
          data: {
            ...node.data,
            primaryPublic: value,
            exposePublic: value ? true : node.data.exposePublic,
          },
        };
      }),
    );
  };

  const handlePortChange = (value: string) => {
    const parsedValue = Number.parseInt(value, 10);
    if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
      return;
    }

    updateSelectedNode((node) => ({
      ...node,
      data: {
        ...node.data,
        appPort: parsedValue,
      },
    }));
  };

  const handleEnvChange = (envId: string, field: "name" | "value", value: string) => {
    updateSelectedNode((node) => ({
      ...node,
      data: {
        ...node.data,
        env: node.data.env.map((entry) =>
          entry.id === envId ? { ...entry, [field]: value } : entry,
        ),
      },
    }));
  };

  const handleAddEnv = () => {
    updateSelectedNode((node) => ({
      ...node,
      data: {
        ...node.data,
        env: [...node.data.env, createEmptyEnvVar()],
      },
    }));
  };

  const handleAddEnvTemplate = (template: EnvTemplate) => {
    updateSelectedNode((node) => {
      const existing = node.data.env.some((entry) => entry.name === template.name);
      if (existing) {
        return node;
      }

      return {
        ...node,
        data: {
          ...node.data,
          env: [
            ...node.data.env,
            {
              id: crypto.randomUUID(),
              name: template.name,
              value: template.value,
              secret: false,
            },
          ],
        },
      };
    });
  };

  const handleRemoveEnv = (envId: string) => {
    updateSelectedNode((node) => ({
      ...node,
      data: {
        ...node.data,
        env: node.data.env.filter((entry) => entry.id !== envId),
      },
    }));
  };

  const handleImportEnvFile = async (file: File) => {
    if (!selectedNode) {
      return;
    }

    try {
      const importedEntries = parseCanvasEnvFile(await file.text());
      if (importedEntries.length === 0) {
        toast.error(translateNow("No valid environment variables were found in that file."));
        return;
      }

      updateSelectedNode((node) => {
        const mergedEntries = new Map(
          node.data.env.map((entry) => [
            entry.name,
            { ...entry },
          ]),
        );

        for (const entry of importedEntries) {
          const existingEntry = mergedEntries.get(entry.name);
          mergedEntries.set(entry.name, {
            id: existingEntry?.id || crypto.randomUUID(),
            name: entry.name,
            value: entry.value,
            secret: entry.secret,
          });
        }

        return {
          ...node,
          data: {
            ...node.data,
            env: Array.from(mergedEntries.values()),
          },
        };
      });

      toast.success(translateNow("Imported {0} environment variable{1}.", [importedEntries.length, importedEntries.length === 1 ? "" : "s"]));
    } catch {
      toast.error(translateNow("Could not read that environment file."));
    }
  };

  const handleEnvSecretChange = (envId: string, value: boolean) => {
    updateSelectedNode((node) => ({
      ...node,
      data: {
        ...node.data,
        env: node.data.env.map((entry) =>
          entry.id === envId ? { ...entry, secret: value } : entry,
        ),
      },
    }));
  };

  const handleDeleteSelectedNodes = (nodeIds?: string[]) => {
    const fallbackSelectedNodeId = nodes.find((node) => node.selected)?.id ?? null;
    const targetNodeIds = new Set(
      nodeIds && nodeIds.length > 0
        ? nodeIds
        : selectedNodeIds.length > 0
          ? selectedNodeIds
          : selectedNode
            ? [selectedNode.id]
            : fallbackSelectedNodeId
              ? [fallbackSelectedNodeId]
              : [],
    );

    if (targetNodeIds.size === 0) {
      return;
    }

    setNodes((currentNodes) => currentNodes.filter((node) => !targetNodeIds.has(node.id)));
    setEdges((currentEdges) =>
      currentEdges.filter(
        (edge) => !targetNodeIds.has(edge.source) && !targetNodeIds.has(edge.target),
      ),
    );
    clearSelection();
  };

  const handleDeleteSelectedEdge = () => {
    const fallbackSelectedEdgeId = edges.find((edge) => edge.selected)?.id ?? null;
    const targetEdgeIds = new Set(
      selectedEdgeIds.length > 0
        ? selectedEdgeIds
        : selectedEdge
          ? [selectedEdge.id]
          : fallbackSelectedEdgeId
            ? [fallbackSelectedEdgeId]
            : [],
    );

    if (targetEdgeIds.size === 0) {
      return;
    }

    setEdges((currentEdges) => currentEdges.filter((edge) => !targetEdgeIds.has(edge.id)));
    setSelectedEdgeId(null);
  };

  const handleSelectedEdgeKindChange = (value: string) => {
    const normalizedValue = value.trim();
    if (!selectedEdge) {
      return;
    }

    setEdges((currentEdges) =>
      currentEdges.map((edge) =>
        edge.id === selectedEdge.id
          ? {
              ...edge,
              label: getRelationshipLabel(normalizedValue || "depends_on"),
              data: {
                ...edge.data,
                kind: normalizedValue || "depends_on",
              },
            }
          : edge,
      ),
    );
  };

  const handleDeleteSelected = () => {
    if (selectedNodeIds.length > 0 || selectedNode) {
      handleDeleteSelectedNodes();
      return;
    }

    if (selectedEdgeIds.length > 0 || selectedEdge) {
      handleDeleteSelectedEdge();
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) {
        return;
      }

      if (event.key !== "Delete" && event.key !== "Backspace") {
        return;
      }

      const target = event.target;
      if (
        target instanceof HTMLInputElement
        || target instanceof HTMLTextAreaElement
        || target instanceof HTMLSelectElement
        || (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return;
      }

      if (selectedNodeIds.length === 0 && selectedEdgeIds.length === 0 && !selectedNode && !selectedEdge) {
        return;
      }

      event.preventDefault();
      if (selectedNodeIds.length > 0 || selectedNode) {
        const fallbackSelectedNodeId = nodes.find((node) => node.selected)?.id ?? null;
        const targetNodeIds = new Set(
          selectedNodeIds.length > 0
            ? selectedNodeIds
            : selectedNode
              ? [selectedNode.id]
              : fallbackSelectedNodeId
                ? [fallbackSelectedNodeId]
                : [],
        );

        if (targetNodeIds.size === 0) {
          return;
        }

        setNodes((currentNodes) => currentNodes.filter((node) => !targetNodeIds.has(node.id)));
        setEdges((currentEdges) =>
          currentEdges.filter(
            (edge) => !targetNodeIds.has(edge.source) && !targetNodeIds.has(edge.target),
          ),
        );
        clearSelection();
        return;
      }

      if (selectedEdgeIds.length > 0 || selectedEdge) {
        const fallbackSelectedEdgeId = edges.find((edge) => edge.selected)?.id ?? null;
        const targetEdgeIds = new Set(
          selectedEdgeIds.length > 0
            ? selectedEdgeIds
            : selectedEdge
              ? [selectedEdge.id]
              : fallbackSelectedEdgeId
                ? [fallbackSelectedEdgeId]
                : [],
        );

        if (targetEdgeIds.size === 0) {
          return;
        }

        setEdges((currentEdges) => currentEdges.filter((edge) => !targetEdgeIds.has(edge.id)));
        setSelectedEdgeId(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [edges, nodes, selectedEdge, selectedEdgeIds, selectedNode, selectedNodeIds]);

  const handleAutoLayout = () => {
    setNodes((currentNodes) => layoutNodesByArchitectureRole(currentNodes));

    window.setTimeout(() => {
      reactFlowInstance?.fitView({
        padding: 0.16,
        duration: 420,
      });
    }, 60);
  };

  const handleClearLinks = () => {
    setEdges([]);
    setSelectedEdgeId(null);
  };

  const handleClearCanvas = () => {
    setNodes([]);
    setEdges([]);
    clearSelection();
  };

  const handleMiniMapToggle = () => {
    if (isDesktop) {
      setShowDesktopMiniMap((current) => !current);
      return;
    }

    setShowMobileMiniMap((current) => !current);
  };

  const handleDeploy = async (bypassGuardrail = false) => {
    const trimmedProjectName = currentProjectName.trim();
    const resolvedBranch = (currentBranch || "main").trim();
    if (!trimmedProjectName) {
      setDeployStatus("error");
      toast.error(translateNow("Finish the import step with a project name before deploying."));
      return;
    }

    if (!resolvedUserId || resolvedUserId.trim().length === 0) {
      setDeployStatus("error");
      toast.error(translateNow("A valid authenticated backend user was not found for this session."));
      return;
    }

    if (nodes.length === 0) {
      setDeployStatus("error");
      toast.error(translateNow("Add at least one detected service to the architecture before deploying."));
      return;
    }

    const payloadValidationMessage = validateDeployNodes(nodes);
    if (payloadValidationMessage) {
      setDeployStatus("error");
      toast.error(payloadValidationMessage);
      return;
    }

    const repositoryByServiceKey = new Map(
      resolvedRepositories.map((repository) => [
        `${repository.fullName.trim().toLowerCase()}::${repository.htmlUrl.trim().toLowerCase()}`,
        repository,
      ]),
    );
    const privateRepoServicesMissingCredentials = nodes.filter((node) => {
      const repoFullName = node.data.repoFullName.trim().toLowerCase();
      const repoUrl = node.data.repoUrl.trim().toLowerCase();
      const repository = repositoryByServiceKey.get(`${repoFullName}::${repoUrl}`);
      return Boolean(repository?.privateRepo) && node.data.repoCredentialsId.trim().length === 0;
    });

    if (privateRepoServicesMissingCredentials.length > 0) {
      setDeployStatus("error");
      toast.error(
        translateNow("Set Repo Credentials ID before deploy for private repo service{0}: {1}.", [privateRepoServicesMissingCredentials.length > 1 ? "s" : "", privateRepoServicesMissingCredentials.map((node) => node.data.name).join(", ")]),
      );
      return;
    }

    if (!bypassGuardrail) {
      const warnings = collectUnresolvedLocalhostWarnings(nodes, edges);
      if (warnings.length > 0) {
        setGuardrailWarnings(warnings);
        return;
      }
    }
    setGuardrailWarnings([]);

    setDeployStatus("loading");
    deployToastIdRef.current = toast.loading(translateNow("Sending deployment request to the backend..."));

    const redirectToDeploymentLogs = (
      projectId: string,
      projectName: string,
      queueItemId: string | number,
      jenkinsJobName: string | null | undefined,
    ) => {
      const parsedQueueItemId = parsePositiveInteger(queueItemId);
      if (!parsedQueueItemId) {
        return false;
      }

      const nextUrl = new URL("/project/new/deploy", window.location.origin);
      nextUrl.searchParams.set("architecture", "microservices");
      nextUrl.searchParams.set("projectId", projectId);
      nextUrl.searchParams.set("projectName", projectName);
      nextUrl.searchParams.set("queueItemId", String(parsedQueueItemId));
      const resolvedJobName = resolveJenkinsJobName(jenkinsJobName || undefined);
      nextUrl.searchParams.set(
        "jenkinsJobName",
        resolvedJobName,
      );
      storeMicroserviceJenkinsContext({
        projectId,
        jenkinsJobName: resolvedJobName,
        queueItemId: parsedQueueItemId,
      });
      if (resolvedRepositories.length > 0) {
        const repositoryLabel =
          resolvedRepositories.length === 1
            ? resolvedRepositories[0]?.fullName || resolvedRepositories[0]?.name || ""
            : `${resolvedRepositories.length} repositories`;
        if (repositoryLabel.trim()) {
          nextUrl.searchParams.set("repository", repositoryLabel.trim());
        }
      }

      router.push(`${nextUrl.pathname}?${nextUrl.searchParams.toString()}`);
      return true;
    };

    const waitForQueuedProjectRedirect = async (projectId: string) => {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const latestProjectResult = await fetchLiveApplicationProjectDetail(projectId);
        const latestProject = latestProjectResult.ok ? latestProjectResult.data : null;
        const latestMicroserviceProject =
          latestProject && latestProject.kind === "microservices"
            ? latestProject.project
            : null;

        if (!latestMicroserviceProject) {
          break;
        }

        const latestStatus = latestMicroserviceProject.status?.trim().toUpperCase() || "";
        const latestQueueItemId = latestMicroserviceProject.queueItemId?.trim() || "";

        if (
          (latestStatus === "BUILDING" || latestStatus === "DEPLOYING" || latestQueueItemId.length > 0)
          && redirectToDeploymentLogs(
            latestMicroserviceProject.id,
            latestMicroserviceProject.name,
            latestQueueItemId,
            latestMicroserviceProject.jenkinsJobName,
          )
        ) {
          return true;
        }

        if (latestStatus !== "BUILDING" && latestStatus !== "DEPLOYING") {
          break;
        }

        await new Promise((resolve) => window.setTimeout(resolve, 700));
      }

      return false;
    };

    try {
      const response = await fetch("/api/project-canvas/deploy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          buildDeployPayload({
            projectId: editingProjectId,
            branch: resolvedBranch,
            edges,
            nodes,
            projectName: trimmedProjectName,
            userId: resolvedUserId,
            targetClusterId,
            targetClusterName,
            enableCodeQualityScan,
            enableSecurityReport,
          }),
        ),
      });
      const payload = (await response.json().catch(() => null)) as
        | CanvasDeployResponse
        | { message?: string }
        | null;

      if (!response.ok || !payload || !("projectId" in payload)) {
        if (embedded && editingProjectId) {
          try {
            if (await waitForQueuedProjectRedirect(editingProjectId)) {
              setDeployStatus("success");
              toast.success(translateNow("Redeploy queued."), {
                id: deployToastIdRef.current ?? undefined,
              });
              deployToastIdRef.current = null;
              return;
            }
          } catch {
            // Fall through to the original error toast if the recovery check also fails.
          }
        }

        setDeployStatus("error");
        toast.error(
          payload && "message" in payload && typeof payload.message === "string"
            ? payload.message
            : translateNow("The backend did not accept the microservice deployment payload."),
          {
            id: deployToastIdRef.current ?? undefined,
          },
        );
        deployToastIdRef.current = null;
        return;
      }

      const queueItemId = parsePositiveInteger(payload.queueItemId);
      if (!queueItemId) {
        if (embedded && payload.projectId) {
          if (await waitForQueuedProjectRedirect(payload.projectId)) {
            setDeployStatus("success");
            toast.success(translateNow("Redeploy queued for {0}.", [payload.name]), {
              id: deployToastIdRef.current ?? undefined,
            });
            deployToastIdRef.current = null;
            return;
          }
        }

        setDeployStatus("error");
        toast.error(translateNow("Deployment started, but the Jenkins queue item is missing."), {
          id: deployToastIdRef.current ?? undefined,
        });
        deployToastIdRef.current = null;
        return;
      }

      setDeployStatus("success");
      toast.success(
        embedded
          ? translateNow("Redeploy queued for {0}.", [payload.name])
          : translateNow("Deployment queued for {0}. Opening live logs...", [payload.name]),
        {
        id: deployToastIdRef.current ?? undefined,
        },
      );
      deployToastIdRef.current = null;
      if (
        redirectToDeploymentLogs(
          payload.projectId,
          payload.name,
          queueItemId,
          payload.jenkinsJobName,
        )
      ) {
        return;
      }
      router.refresh();
    } catch {
      setDeployStatus("error");
      toast.error(translateNow("The deployment request could not reach the backend."), {
        id: deployToastIdRef.current ?? undefined,
      });
      deployToastIdRef.current = null;
    }
  };

const handleImportMoreServices = (
  payload: CanvasImportResponse,
  repository: CanvasSelectedRepository,
) => {
  const nextRepositories = dedupeSelectedRepositories([
    ...resolvedRepositories,
    repository,
  ]);
  const nextServices = dedupeImportedServices([
    ...availableServices,
    ...payload.services,
  ]);
  const nextImportMode: CanvasImportMode =
    nextRepositories.length > 1 ? "multi-repo" : persistedCanvasDraft.importMode;
  const nextScannedAt = Date.now();

  dispatch(
    appendProjectCanvasServices({
      repository,
      services: payload.services,
    }),
  );
  dispatch(
    setProjectCanvasDraft({
      branch: currentBranch,
      importMode: nextImportMode,
      projectName: currentProjectName,
      repoFullName: currentRepoFullName,
      repoUrl: currentRepoUrl,
      repositories: nextRepositories,
      userId: resolvedUserId || "",
    }),
  );
  setPersistedCanvasDraft((current) => ({
    ...current,
    importMode: nextImportMode,
    repositories: nextRepositories,
    scannedAt: nextScannedAt,
    services: nextServices,
  }));

  if (!embedded) {
    saveProjectCanvasDraftStorage({
      branch: currentBranch,
      importMode: nextImportMode,
      projectName: currentProjectName,
      repoFullName: currentRepoFullName,
      repoUrl: currentRepoUrl,
      repositories: nextRepositories,
      scannedAt: nextScannedAt,
      services: nextServices,
      userId: resolvedUserId || "",
    });
  }

  toast.success(
    translateNow("Added {0} service{1} from {2}.", [payload.services.length, payload.services.length === 1 ? "" : "s", payload.repository.fullName]),
  );
  setDeployStatus("idle");
};

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    if (embedded) {
      return;
    }

    saveProjectCanvasDraftStorage({
      branch: currentBranch,
      importMode: persistedCanvasDraft.importMode,
      projectName: currentProjectName,
      repoFullName: currentRepoFullName,
      repoUrl: currentRepoUrl,
      repositories: resolvedRepositories,
      scannedAt: currentScannedAt,
      services: availableServices,
      userId: resolvedUserId || "",
    });
  }, [
    availableServices,
    currentBranch,
    currentProjectName,
    currentRepoFullName,
    currentRepoUrl,
    currentScannedAt,
    embedded,
    persistedCanvasDraft.branch,
    persistedCanvasDraft.importMode,
    persistedCanvasDraft.projectName,
    persistedCanvasDraft.repoFullName,
    persistedCanvasDraft.repoUrl,
    persistedCanvasDraft.scannedAt,
    resolvedRepositories,
    resolvedUserId,
    hydrated,
  ]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    if (embedded) {
      return;
    }

    saveProjectCanvasLayoutStorage({
      edges,
      nodes,
    });
  }, [edges, embedded, hydrated, nodes]);

  if (!hydrated) {
    return (
      <RouteLoader
      title={t("Preparing Architecture")}
      description={loadingProjectCanvas
              ? t("Loading the saved project architecture...")
              : t("Loading your saved microservice workspace...")}
    />
    );
  }

  if (availableServices.length === 0) {
    return (
      <section className="grid min-h-[calc(100vh-220px)] w-full place-items-center">
        <div className="a8s-glass-card grid max-w-2xl gap-5 rounded-2xl px-8 py-8 text-center">
          <span className="mx-auto inline-flex h-17 w-17 items-center justify-center rounded-xl bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
            <ScanLine size={30} />
          </span>

          <div className="grid gap-2">
            <h1 className="text-[34px] font-semibold tracking-[-0.04em] text-(--dashboard-text)">
              {embedded ? t("No saved services yet") : t("Scan a repository first")}
            </h1>
            <p className="text-sm leading-7 text-(--dashboard-muted)">
              {embedded
                ? t("This project does not have a saved architecture yet. Add services here or return to the import flow if you want to rebuild it from repositories.")
                : t("The architecture view only shows detected microservice services now. Start from the import step, scan the repository, then come back here to map relationships and deploy.")}
            </p>
          </div>

          {embedded ? null : (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/project/new/import"
                className="a8s-btn-primary min-h-9 px-4 text-[13px] no-underline"
              >
                <Workflow size={16} />
                {t("Go to Import Scan")}
              </Link>
              <Link
                href="/project/new/setup?architecture=microservice"
                className="a8s-btn-glass min-h-9 px-4 text-[13px] font-semibold no-underline"
              >
                <ArrowLeft size={16} />
                {t("Back to Setup")}
              </Link>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      className={`grid w-full min-w-0 max-w-full grid-rows-[auto_minmax(0,1fr)] overflow-hidden ${
        embedded
          ? "h-[min(74vh,860px)] min-h-170 gap-3.5"
          : "h-[calc(100dvh-5rem)] min-h-160 gap-3.5"
      }`}
    >
      <CanvasWorkspaceHeader
        description={embedded
          ? t("Keep the service map up to date here. Redeploy when you want the latest architecture to roll out.")
          : undefined}
        onAddServices={() => setIsAddServicesOpen(true)}
        canDeploy={canDeploy}
        deployLabel={deployStatus === "loading" ? "Deploying..." : embedded ? "Save & Redeploy" : "Deploy"}
        isDeploying={deployStatus === "loading"}
        onDeploy={() => handleDeploy(false)}
        enableCodeQualityScan={enableCodeQualityScan}
        onToggleCodeQualityScan={handleToggleCodeQualityScan}
        enableSecurityReport={enableSecurityReport}
        onToggleSecurityReport={handleToggleSecurityReport}
        title={embedded ? t("Project Architecture") : undefined}
        variant={embedded ? "embedded" : "standalone"}
      />

      <div
        className={`grid min-h-0 min-w-0 max-w-full gap-3.5 overflow-hidden ${
          isDesktop && showDesktopPalette && hasSelection
            ? "xl:grid-cols-[17.5rem_minmax(0,1fr)_22rem]"
            : isDesktop && showDesktopPalette
              ? "xl:grid-cols-[17.5rem_minmax(0,1fr)]"
              : isDesktop && hasSelection
                ? "xl:grid-cols-[minmax(0,1fr)_22rem]"
                : "xl:grid-cols-[minmax(0,1fr)]"
        }`}
      >
        {expandedPanel && typeof document !== "undefined"
          ? createPortal(
              <div
                className="fixed inset-0 bg-slate-900/40 dark:bg-black/65"
                style={{ zIndex: 9990 }}
                onClick={() => setExpandedPanel(null)}
                aria-hidden="true"
              />,
              document.body,
            )
          : null}

        {isDesktop && showDesktopPalette ? (
          (() => {
            const paletteNode = (
              <div
                className={
                  expandedPanel === "palette"
                    ? "fixed inset-x-4 inset-y-6 mx-auto max-w-[1120px] overflow-hidden md:inset-y-8"
                    : "hidden h-full min-h-0 w-[17.5rem] min-w-[17.5rem] max-w-[17.5rem] overflow-hidden xl:block"
                }
                style={expandedPanel === "palette" ? { zIndex: 9999 } : undefined}
              >
                <CanvasPalette
                  className={
                    expandedPanel === "palette"
                      ? "h-full w-full"
                      : "h-full w-full min-w-0 max-w-full"
                  }
                  collapsed={false}
                  isExpanded={expandedPanel === "palette"}
                  nodes={nodes}
                  onAddAll={handleAddAllServices}
                  onAddService={addServiceToCanvas}
                  onClose={() => {
                    if (expandedPanel === "palette") {
                      setExpandedPanel(null);
                    } else {
                      setShowDesktopPalette(false);
                    }
                  }}
                  onSearchChange={setServiceSearch}
                  onToggleExpand={() =>
                    setExpandedPanel((current) =>
                      current === "palette" ? null : "palette",
                    )
                  }
                  searchValue={serviceSearch}
                  services={filteredServices}
                  showCloseButton
                />
              </div>
            );
            return expandedPanel === "palette" && typeof document !== "undefined"
              ? createPortal(paletteNode, document.body)
              : paletteNode;
          })()
        ) : null}

        {(() => {
          const canvasNode = (
            <div
              className={
                isFullscreen
                  ? "a8s-glass-card fixed inset-3 flex flex-col overflow-hidden rounded-2xl shadow-[var(--glass-panel-shadow)] md:inset-5"
                  : "a8s-glass-card relative flex h-full min-h-0 min-w-0 max-w-full flex-col overflow-hidden rounded-2xl"
              }
              style={
                isFullscreen
                  ? {
                      zIndex: 9999,
                      backgroundColor: "color-mix(in srgb, var(--app-surface) 97%, transparent)",
                    }
                  : undefined
              }
            >
          <CanvasToolbar
            canDeleteSelected={Boolean(
              selectedNode
              || selectedEdge
              || selectedNodeIds.length > 0
              || selectedEdgeIds.length > 0,
            )}
            className=""
            isFullscreen={isFullscreen}
            onAutoLayout={handleAutoLayout}
            onClearCanvas={handleClearCanvas}
            onClearLinks={handleClearLinks}
            onDeleteSelected={handleDeleteSelected}
            onFit={() => reactFlowInstance?.fitView({ duration: 320, padding: 0.18 })}
            onMiniMapToggle={handleMiniMapToggle}
            onToggleFullscreen={() => {
              setExpandedPanel((current) =>
                current === "canvas" ? null : "canvas",
              );
              window.setTimeout(() => {
                reactFlowInstance?.fitView({ duration: 240, padding: 0.16 });
              }, 80);
            }}
            onSnapToggle={() => setSnapToGrid((current) => !current)}
            onTogglePalette={() => {
              if (isDesktop) {
                setShowDesktopPalette((current) => !current);
                return;
              }

              setShowMobilePalette((current) => !current);
            }}
            onToolModeChange={(value) => setToolMode(value)}
            onZoomIn={() => reactFlowInstance?.zoomIn({ duration: 180 })}
            onZoomOut={() => reactFlowInstance?.zoomOut({ duration: 180 })}
            showMiniMap={showMiniMap}
            showPalette={showPalette}
            snapToGrid={snapToGrid}
            toolMode={toolMode}
          />

          {nodes.length === 0 ? (
            <CanvasEmptyState
              onAddAll={handleAddAllServices}
              onOpenPalette={() => {
                if (isDesktop) {
                  setShowDesktopPalette(true);
                  return;
                }

                setShowMobilePalette(true);
              }}
              serviceCount={availableServices.length}
            />
          ) : null}

          <div
            ref={canvasViewportRef}
            className="relative min-h-0 w-full flex-1"
            onDrop={handleCanvasDrop}
            onDragEnter={handleCanvasDragEnter}
            onDragLeave={handleCanvasDragLeave}
            onDragOver={handleCanvasDragOver}
          >
            <div
              className={`pointer-events-none absolute inset-4 z-10 rounded-7.5 border-2 border-dashed transition-all duration-200 ${
                isCanvasDropActive
                  ? "border-[color-mix(in_srgb,var(--dashboard-accent)_44%,var(--dashboard-border)_56%)] bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_18%,transparent)] opacity-100 shadow-[var(--glass-panel-shadow)]"
                  : "border-transparent bg-transparent opacity-0"
              }`}
            >
              <div className="grid h-full place-items-center px-6 text-center">
                <div className="a8s-glass-panel grid gap-2 rounded-2xl px-6 py-5">
                  <span className="text-sm font-semibold text-(--dashboard-accent)">
                    {t("Drop Target Ready")}
                  </span>
                  <span className="text-sm font-semibold text-(--dashboard-text)">
                    {t("Drop the service anywhere in the architecture")}
                  </span>
                  <span className="text-sm leading-6 text-(--dashboard-muted)">
                    {t("We'll place it there and keep the deployment flow ready for the next connection.")}
                  </span>
                </div>
              </div>
            </div>

            <ReactFlow
              nodeTypes={nodeTypes}
              nodes={nodes}
              edges={edges}
              onInit={setReactFlowInstance}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onSelectionChange={handleSelectionChange}
              onConnect={handleConnect}
              onNodeClick={handleNodeClick}
              onEdgeClick={handleEdgeClick}
              onPaneClick={() => {
                setIsCanvasDropActive(false);
                clearSelection();
              }}
              fitView
              minZoom={0.2}
              maxZoom={2.2}
              snapToGrid={snapToGrid}
              snapGrid={[24, 24]}
              panOnScroll
              panOnScrollSpeed={1.1}
              zoomOnPinch
              zoomOnScroll={false}
              zoomOnDoubleClick={false}
              panOnDrag={toolMode === "pan" ? true : [1, 2]}
              selectionOnDrag={toolMode === "select"}
              selectionKeyCode={null}
              deleteKeyCode={null}
              proOptions={{ hideAttribution: true }}
              className="touch-none [&_.react-flow__renderer]:bg-transparent [&_.react-flow__edge-textbg]:fill-(--dashboard-panel) [&_.react-flow__selection]:border-(--dashboard-accent) [&_.react-flow__selection]:bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_20%,transparent)]"
            >
              <Background
                gap={18}
                size={1.6}
                color="rgba(100, 116, 139, 0.32)"
                variant={BackgroundVariant.Dots}
              />

              {showMiniMap ? (
                <MiniMap
                  pannable
                  zoomable
                  className="bottom-20! right-3! h-36! w-56! rounded-xl! border! border-(--glass-elevated-border)! bg-(--glass-elevated-bg)! shadow-(--glass-elevated-shadow)!"
                  maskColor="color-mix(in srgb, var(--dashboard-panel-soft) 30%, transparent)"
                  nodeBorderRadius={18}
                  nodeColor="var(--dashboard-accent)"
                />
              ) : null}
            </ReactFlow>
          </div>

          {guardrailWarnings.length > 0 ? (
            <ViewportPortal>
              <div
                role="dialog"
                aria-modal="true"
                aria-label={t("Pre-Deploy localhost Guardrail")}
                className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 p-4 dark:bg-black/55"
              >
                <div className="a8s-glass-card w-full max-w-lg rounded-2xl p-6">
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-content">
                      {t("Pre-Deploy Localhost Guardrail (")}{guardrailWarnings.length})
                    </p>
                    <p className="text-xs leading-relaxed text-content/75">
                      {t("These scanned config entries still point to")}{" "}<code>localhost</code>{" "}{t("or")}{" "}<code>127.0.0.1</code>{" "}{t("without a matching canvas arrow or Environment Variable override. In Kubernetes, pods cannot reach other services on localhost.")}
                    </p>
                  </div>

                  <div className="mt-4 max-h-60 space-y-2 overflow-y-auto pr-1">
                    {guardrailWarnings.map((warning, idx) => (
                      <div
                        key={`${warning.serviceId}-${warning.key}-${idx}`}
                        className="rounded-xl border border-amber-500/25 bg-amber-500/5 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-content">{warning.serviceName}</span>
                          <span className="rounded-full bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                            {warning.key}
                          </span>
                        </div>
                        <p className="mt-1 truncate font-mono text-[11px] text-content/70">
                          {warning.url}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const firstServiceId = guardrailWarnings[0]?.serviceId || null;
                        setGuardrailWarnings([]);
                        if (firstServiceId) {
                          setSelectedNodeId(firstServiceId);
                          setSelectedEdgeId(null);
                        }
                      }}
                      className="rounded-full border border-border bg-background/80 px-4 py-2 text-xs font-semibold text-content transition hover:bg-background"
                    >
                      {t("Go Fix in Inspector")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void handleDeploy(true);
                      }}
                      className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                    >
                      {t("Deploy Anyway")}
                    </button>
                  </div>
                </div>
              </div>
            </ViewportPortal>
          ) : null}

          {deployStatus === "loading" ? (
            <ViewportPortal>
              <div
                role="dialog"
                aria-modal="true"
                aria-label={t("Deploying microservices")}
                className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 p-4 dark:bg-black/55"
              >
                <div className="a8s-glass-card flex w-full max-w-sm flex-col items-center gap-3 rounded-2xl px-6 py-7 text-center">
                  <div className="grid h-12 w-12 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <LoaderCircle size={22} className="animate-spin" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-content">
                      {t("Deploying microservices...")}
                    </p>
                    <p className="text-xs leading-relaxed text-content/70">
                      {t("Submitting stack to workspace & queuing Jenkins pipeline...")}
                    </p>
                  </div>
                </div>
              </div>
            </ViewportPortal>
          ) : null}
            </div>
          );
          return isFullscreen && typeof document !== "undefined"
            ? createPortal(canvasNode, document.body)
            : canvasNode;
        })()}

        {isDesktop && hasSelection ? (
          (() => {
            const inspectorNode = (
              <div
                className={
                  expandedPanel === "inspector"
                    ? "fixed inset-x-4 inset-y-6 mx-auto max-w-[1120px] overflow-hidden md:inset-y-8"
                    : "hidden h-full min-h-0 w-[22rem] min-w-[22rem] max-w-[22rem] overflow-hidden xl:block"
                }
                style={expandedPanel === "inspector" ? { zIndex: 9999 } : undefined}
              >
                <CanvasInspector
                  className={
                    expandedPanel === "inspector"
                      ? "h-full w-full"
                      : "h-full w-full min-w-0 max-w-full"
                  }
                  isExpanded={expandedPanel === "inspector"}
                  nodes={nodes}
                  onClose={() => {
                    if (expandedPanel === "inspector") {
                      setExpandedPanel(null);
                    } else {
                      clearSelection();
                    }
                  }}
                  onToggleExpand={() =>
                    setExpandedPanel((current) =>
                      current === "inspector" ? null : "inspector",
                    )
                  }
                  onAddEnv={handleAddEnv}
                  onImportEnvFile={handleImportEnvFile}
                  onAddEnvTemplate={handleAddEnvTemplate}
                  onExposureChange={handleExposureChange}
                  onDeleteSelectedEdge={handleDeleteSelectedEdge}
                  onSelectedEdgeKindChange={handleSelectedEdgeKindChange}
                  onEnvChange={handleEnvChange}
                  onEnvSecretChange={handleEnvSecretChange}
                  onInspectorFieldChange={handleInspectorFieldChange}
                  onPortChange={handlePortChange}
                  onRemoveEnv={handleRemoveEnv}
                  outgoingEdges={selectedOutgoingEdges}
                  selectedEdge={selectedEdge}
                  selectedNode={selectedNode}
                />
              </div>
            );
            return expandedPanel === "inspector" && typeof document !== "undefined"
              ? createPortal(inspectorNode, document.body)
              : inspectorNode;
          })()
        ) : null}

      </div>

      {!isDesktop ? (
        <div
          className={`fixed inset-0 z-40 xl:hidden transition-opacity duration-200 ${
            showMobilePalette ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <button
            type="button"
            aria-label={t("Close components drawer")}
            onClick={() => setShowMobilePalette(false)}
            className="absolute inset-0 bg-black/32"
          />
          <div
            className={`absolute inset-y-0 left-0 w-[min(24rem,100vw)] transform bg-transparent p-3 transition-transform duration-200 ${
              showMobilePalette ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <CanvasPalette
              className="h-full max-h-full overflow-hidden"
              collapsed={false}
              nodes={nodes}
              onAddAll={handleAddAllServices}
              onAddService={addServiceToCanvas}
              onClose={() => setShowMobilePalette(false)}
              onSearchChange={setServiceSearch}
              searchValue={serviceSearch}
              services={filteredServices}
              showCloseButton
            />
          </div>
        </div>
      ) : null}

      {!isDesktop && hasSelection ? (
        <div className="fixed inset-0 z-40 xl:hidden">
          <button
            type="button"
            aria-label={t("Close inspector drawer")}
            onClick={clearSelection}
            className="absolute inset-0 bg-black/32"
          />
          <div className="absolute inset-y-0 right-0 w-[min(26rem,100vw)] transform p-3 transition-transform duration-200 translate-x-0">
            <CanvasInspector
              className="h-full max-h-full overflow-y-auto rounded-xl scrollbar-none [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              nodes={nodes}
              onClose={clearSelection}
              onAddEnv={handleAddEnv}
              onImportEnvFile={handleImportEnvFile}
              onAddEnvTemplate={handleAddEnvTemplate}
              onExposureChange={handleExposureChange}
              onDeleteSelectedEdge={handleDeleteSelectedEdge}
              onSelectedEdgeKindChange={handleSelectedEdgeKindChange}
              onEnvChange={handleEnvChange}
              onEnvSecretChange={handleEnvSecretChange}
              onInspectorFieldChange={handleInspectorFieldChange}
              onPortChange={handlePortChange}
              onRemoveEnv={handleRemoveEnv}
              outgoingEdges={selectedOutgoingEdges}
              selectedEdge={selectedEdge}
              selectedNode={selectedNode}
            />
          </div>
        </div>
      ) : null}

      <CanvasAddServicesDialog
        onClose={() => setIsAddServicesOpen(false)}
        onImportSuccess={handleImportMoreServices}
        open={isAddServicesOpen}
      />
    </section>
  );
}
