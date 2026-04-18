"use client";

import type {
  CanvasFlowEdge,
  CanvasFlowNode,
  CanvasImportedService,
  ServiceCanvasNodeData,
} from "@/types/project-canvas";

type ServiceIdentity = Pick<CanvasImportedService, "id" | "name" | "path" | "repoFullName">
  | Pick<ServiceCanvasNodeData, "id" | "name" | "path" | "repoFullName">;

export function getImportedServiceKey(service: ServiceIdentity) {
  const explicitId = service.id?.trim();
  if (explicitId) {
    return explicitId;
  }

  return `${service.repoFullName.trim()}::${service.path.trim()}::${service.name.trim()}`;
}

export function getCanvasNodeId(service: ServiceIdentity) {
  return `service::${getImportedServiceKey(service)}`;
}

export function getCanvasEdgeId(source: string, target: string) {
  return `edge::${source}=>${target}`;
}

export function normalizeStoredCanvasLayout(layout: {
  edges: CanvasFlowEdge[];
  nodes: CanvasFlowNode[];
}) {
  const nodeIdMap = new Map<string, string>();
  const seenNodeIds = new Set<string>();
  const normalizedNodes: CanvasFlowNode[] = [];

  for (const node of layout.nodes) {
    const nextNodeId = getCanvasNodeId(node.data);
    nodeIdMap.set(node.id, nextNodeId);

    if (seenNodeIds.has(nextNodeId)) {
      continue;
    }

    seenNodeIds.add(nextNodeId);
    normalizedNodes.push({
      ...node,
      id: nextNodeId,
      data: {
        ...node.data,
        id: getImportedServiceKey(node.data),
        name: node.data.name.trim() || node.data.path.split("/").filter(Boolean).at(-1) || "service",
      },
    });
  }

  const seenEdgeIds = new Set<string>();
  const normalizedEdges: CanvasFlowEdge[] = [];

  for (const edge of layout.edges) {
    const source = nodeIdMap.get(edge.source) ?? edge.source;
    const target = nodeIdMap.get(edge.target) ?? edge.target;

    if (source === target) {
      continue;
    }

    const nextEdgeId = getCanvasEdgeId(source, target);
    if (seenEdgeIds.has(nextEdgeId)) {
      continue;
    }

    seenEdgeIds.add(nextEdgeId);
    normalizedEdges.push({
      ...edge,
      id: nextEdgeId,
      source,
      target,
      label: edge.data?.kind || edge.label || "depends_on",
      data: {
        kind: edge.data?.kind || "depends_on",
      },
    });
  }

  return {
    edges: normalizedEdges,
    nodes: normalizedNodes,
  };
}

export function filterCanvasLayoutByServices(
  layout: {
    edges: CanvasFlowEdge[];
    nodes: CanvasFlowNode[];
  },
  services: CanvasImportedService[],
) {
  const allowedNodeIds = new Set(services.map((service) => getCanvasNodeId(service)));
  const filteredNodes = layout.nodes.filter((node) => allowedNodeIds.has(node.id));
  const filteredNodeIds = new Set(filteredNodes.map((node) => node.id));
  const filteredEdges = layout.edges.filter(
    (edge) => filteredNodeIds.has(edge.source) && filteredNodeIds.has(edge.target),
  );

  return {
    edges: filteredEdges,
    nodes: filteredNodes,
  };
}
