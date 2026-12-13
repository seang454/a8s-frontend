export type CapacityNodePlan = {
  id: string;
  providerId: string;
  planCode: string;
  displayName: string;
  vcpu: number;
  memoryGb: number;
  diskGb: number;
  providerInstanceType?: string;
  priceMonthlyUsd?: number;
  priceHourlyUsd?: number;
};

export type CapacityNodeAllocation = {
  role: "MASTER" | "WORKER";
  count: number;
  plan: CapacityNodePlan;
};

export type CapacityIssue = {
  severity: "UNSUPPORTED" | "WARNING";
  code: string;
  title: string;
  message: string;
};

export type CapacityQuickFix =
  | { kind: "UPGRADE_PLAN"; label: string; targetPlanCode: string }
  | { kind: "ADD_WORKER"; label: string; nextWorkerCount: number }
  | { kind: "SET_MASTERS"; label: string; nextMasterCount: number }
  | { kind: "SWITCH_ENGINE"; label: string; nextEngine: "K3S" };

export type ClusterCapacityResult = {
  status: "OK" | "WARNING" | "UNSUPPORTED";
  issues: CapacityIssue[];
  quickFixes: CapacityQuickFix[];
  summary: {
    totalVcpu: number;
    totalMemoryGb: number;
    totalDiskGb: number;
    estimatedSystemRamGb: number;
    allocatableRamGb: number;
  };
};

export function findNextLargerPlan(
  currentPlan: CapacityNodePlan | undefined,
  availablePlans: CapacityNodePlan[]
): CapacityNodePlan | null {
  if (!currentPlan || availablePlans.length === 0) return null;
  const sorted = [...availablePlans].sort(
    (a, b) => a.vcpu - b.vcpu || a.memoryGb - b.memoryGb || a.diskGb - b.diskGb
  );
  return (
    sorted.find(
      (p) =>
        p.planCode !== currentPlan.planCode &&
        (p.memoryGb > currentPlan.memoryGb ||
          (p.memoryGb === currentPlan.memoryGb && p.vcpu > currentPlan.vcpu))
    ) || null
  );
}

export function evaluateClusterCapacity(params: {
  masterCount: number;
  workerCount: number;
  allocations: CapacityNodeAllocation[];
  availablePlans: CapacityNodePlan[];
  primaryPlan?: CapacityNodePlan;
  engine: "K3S" | "KUBESPRAY" | string;
  installType?: "MANAGED_A8S" | "FRESH_K8S" | string;
  securityProfile?: string;
}): ClusterCapacityResult {
  const {
    masterCount,
    workerCount,
    allocations,
    availablePlans,
    primaryPlan,
    engine,
    installType = "MANAGED_A8S",
    securityProfile = "STANDARD",
  } = params;

  const isKubespray = engine.toUpperCase() === "KUBESPRAY";
  const isManaged = installType.toUpperCase() === "MANAGED_A8S";

  let totalVcpu = 0;
  let totalMemoryGb = 0;
  let totalDiskGb = 0;
  let minNodeVcpu = Infinity;
  let minNodeMemoryGb = Infinity;
  let minNodeDiskGb = Infinity;
  let minMasterMemoryGb = Infinity;
  let minMasterDiskGb = Infinity;

  for (const a of allocations) {
    if (a.count <= 0) continue;
    totalVcpu += a.plan.vcpu * a.count;
    totalMemoryGb += a.plan.memoryGb * a.count;
    totalDiskGb += a.plan.diskGb * a.count;
    minNodeVcpu = Math.min(minNodeVcpu, a.plan.vcpu);
    minNodeMemoryGb = Math.min(minNodeMemoryGb, a.plan.memoryGb);
    minNodeDiskGb = Math.min(minNodeDiskGb, a.plan.diskGb);
    if (a.role === "MASTER") {
      minMasterMemoryGb = Math.min(minMasterMemoryGb, a.plan.memoryGb);
      minMasterDiskGb = Math.min(minMasterDiskGb, a.plan.diskGb);
    }
  }

  if (minNodeVcpu === Infinity && primaryPlan) {
    const totalNodes = Math.max(1, masterCount + workerCount);
    totalVcpu = primaryPlan.vcpu * totalNodes;
    totalMemoryGb = primaryPlan.memoryGb * totalNodes;
    totalDiskGb = primaryPlan.diskGb * totalNodes;
    minNodeVcpu = primaryPlan.vcpu;
    minNodeMemoryGb = primaryPlan.memoryGb;
    minNodeDiskGb = primaryPlan.diskGb;
    minMasterMemoryGb = primaryPlan.memoryGb;
    minMasterDiskGb = primaryPlan.diskGb;
  }

  const perMasterOverhead = isKubespray ? 1.5 : 0.8;
  const managedAddonOverhead = isManaged ? 2.0 : 0.3;
  const estimatedSystemRamGb = Number(
    (masterCount * perMasterOverhead + workerCount * 0.4 + managedAddonOverhead).toFixed(1)
  );
  const allocatableRamGb = Number(Math.max(0, totalMemoryGb - estimatedSystemRamGb).toFixed(1));

  const issues: CapacityIssue[] = [];
  const quickFixes: CapacityQuickFix[] = [];
  const seenFixKinds = new Set<string>();
  const addFix = (fix: CapacityQuickFix) => {
    if (!seenFixKinds.has(fix.kind)) {
      seenFixKinds.add(fix.kind);
      quickFixes.push(fix);
    }
  };

  const nextPlan = findNextLargerPlan(primaryPlan, availablePlans);
  const addUpgradePlanFix = () => {
    if (nextPlan) {
      addFix({
        kind: "UPGRADE_PLAN",
        label: `Upgrade to ${nextPlan.planCode} (${nextPlan.vcpu}C/${nextPlan.memoryGb}G/${nextPlan.diskGb}G)`,
        targetPlanCode: nextPlan.planCode,
      });
    }
  };

  // 1. Hard physical minimums for any Kubernetes node
  if (minNodeVcpu < 2 || minNodeMemoryGb < 2 || minNodeDiskGb < 20) {
    issues.push({
      severity: "UNSUPPORTED",
      code: "NODE_BELOW_K8S_MIN",
      title: "Node plan below Kubernetes minimum",
      message: `Each node must have at least 2 vCPU, 2 GB RAM, and 20 GB Disk (selected minimum: ${minNodeVcpu}C / ${minNodeMemoryGb}G / ${minNodeDiskGb}G).`,
    });
    addUpgradePlanFix();
  }

  // 2. Kubespray control-plane minimum (etcd + kube-apiserver + controller-manager + CoreDNS + CNI)
  if (isKubespray && (minMasterMemoryGb < 4 || minMasterDiskGb < 30)) {
    issues.push({
      severity: "UNSUPPORTED",
      code: "KUBESPRAY_MASTER_TOO_SMALL",
      title: "Master node too small for Kubespray",
      message: `Kubespray control-plane nodes require at least 4 GB RAM and 30 GB Disk to avoid etcd/apiserver OOMKills (currently ${minMasterMemoryGb} GB RAM, ${minMasterDiskGb} GB Disk).`,
    });
    addUpgradePlanFix();
    addFix({ kind: "SWITCH_ENGINE", label: "Switch to K3s", nextEngine: "K3S" });
  }

  // 3. Total cluster RAM minimum
  const minClusterRam = isManaged ? 6 : 4;
  if (totalMemoryGb > 0 && totalMemoryGb < minClusterRam) {
    issues.push({
      severity: "UNSUPPORTED",
      code: "CLUSTER_RAM_TOO_LOW",
      title: isManaged
        ? "Insufficient RAM for Managed A8S cluster"
        : "Insufficient total cluster RAM",
      message: isManaged
        ? `Managed A8S clusters (Kubernetes + Ingress + Longhorn + Argo CD + a8s-agent) require at least ${minClusterRam} GB total RAM (currently ${totalMemoryGb} GB).`
        : `Cluster requires at least ${minClusterRam} GB total RAM (currently ${totalMemoryGb} GB).`,
    });
    addUpgradePlanFix();
    addFix({
      kind: "ADD_WORKER",
      label: `Add Worker (${workerCount + 1})`,
      nextWorkerCount: workerCount + 1,
    });
  }

  // 4. Single-node (0 workers) with < 4 GB RAM
  if (workerCount === 0 && masterCount === 1 && totalMemoryGb > 0 && totalMemoryGb < 4) {
    issues.push({
      severity: "UNSUPPORTED",
      code: "SINGLE_NODE_TOO_SMALL",
      title: "Single-node cluster needs a worker or larger plan",
      message:
        "A 1-master, 0-worker cluster below 4 GB RAM cannot run both the control plane and application workloads.",
    });
    addFix({
      kind: "ADD_WORKER",
      label: "Add 1 Worker",
      nextWorkerCount: 1,
    });
    addUpgradePlanFix();
  }

  // 5. Advisory: Tight capacity for Managed A8S (< 8 GB total or < 4 total vCPU)
  const hasBlocking = issues.some((i) => i.severity === "UNSUPPORTED");
  if (!hasBlocking && isManaged && (totalMemoryGb < 8 || totalVcpu < 4)) {
    issues.push({
      severity: "WARNING",
      code: "TIGHT_MANAGED_CAPACITY",
      title: "Tight capacity for Managed A8S workloads",
      message: `System components (${engine} + Longhorn + Argo CD + Ingress) use ~${estimatedSystemRamGb} GB RAM, leaving ~${allocatableRamGb} GB for your apps. Increasing workers or upgrading the Node Plan is recommended.`,
    });
    addUpgradePlanFix();
    addFix({
      kind: "ADD_WORKER",
      label: `Add Worker (${workerCount + 1})`,
      nextWorkerCount: workerCount + 1,
    });
  }

  // 6. Advisory: Production HA / Enterprise with < 3 masters
  if (
    (securityProfile === "PRODUCTION_HA" || securityProfile === "ENTERPRISE") &&
    masterCount < 3
  ) {
    issues.push({
      severity: "WARNING",
      code: "NON_HA_CONTROL_PLANE",
      title: "Control plane is not High-Availability",
      message: `${securityProfile} recommends 3 master nodes for etcd quorum fault tolerance (currently ${masterCount}).`,
    });
    addFix({
      kind: "SET_MASTERS",
      label: "Use 3 Masters (HA)",
      nextMasterCount: 3,
    });
  }

  const status: ClusterCapacityResult["status"] = hasBlocking
    ? "UNSUPPORTED"
    : issues.length > 0
      ? "WARNING"
      : "OK";

  return {
    status,
    issues,
    quickFixes,
    summary: {
      totalVcpu,
      totalMemoryGb,
      totalDiskGb,
      estimatedSystemRamGb,
      allocatableRamGb,
    },
  };
}
