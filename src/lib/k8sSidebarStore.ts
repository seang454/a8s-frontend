"use client";

import { useSyncExternalStore } from "react";

export type K8sSidebarState = {
  clusterId: string | null;
  clusterName: string | null;
  connected: boolean;
  activeKind: string;
};

let state: K8sSidebarState = {
  clusterId: null,
  clusterName: null,
  connected: false,
  activeKind: "overview",
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function enterClusterDashboard(clusterId: string, clusterName: string, connected: boolean) {
  const isNewCluster = state.clusterId !== clusterId;
  state = {
    clusterId,
    clusterName,
    connected,
    activeKind: isNewCluster ? "overview" : state.activeKind,
  };
  emit();
}

export function exitClusterDashboard(notifyPage = false) {
  if (state.clusterId === null) return;
  state = {
    clusterId: null,
    clusterName: null,
    connected: false,
    activeKind: "overview",
  };
  emit();
  if (notifyPage && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("a8s:exit-cluster-dashboard"));
  }
}

export function setK8sDashboardKind(kind: string) {
  if (state.activeKind === kind) return;
  state = { ...state, activeKind: kind };
  emit();
}

export function useK8sSidebarStore(): K8sSidebarState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => state
  );
}
