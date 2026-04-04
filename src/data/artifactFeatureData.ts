import type {
  ArtifactFeatureBenefitKey,
} from "@/types/artifactFeature";

type ArtifactFeatureBenefitMeta = {
  key: ArtifactFeatureBenefitKey;
  accent: string;
};

type ArtifactFeatureHeroBadgeMeta = {
  key: string;
  accent: string;
  icon:
    | "shield"
    | "bug"
    | "bell"
    | "audit"
    | "package"
    | "lock";
  position:
    | "topLeft"
    | "topRight"
    | "right"
    | "bottomRight"
    | "bottomLeft"
    | "left";
};

const artifactFeatureBenefitMeta: ArtifactFeatureBenefitMeta[] = [
  { key: "trivy", accent: "#ff6a22" },
  { key: "rbac", accent: "#3b82f6" },
  { key: "webhooks", accent: "#fb923c" },
  { key: "audit", accent: "#f59e0b" },
];

const artifactFeatureHeroBadgeMeta: ArtifactFeatureHeroBadgeMeta[] = [
  { key: "shield", accent: "#ff6a22", icon: "shield", position: "topLeft" },
  { key: "bug", accent: "#ef4444", icon: "bug", position: "topRight" },
  { key: "bell", accent: "#f59e0b", icon: "bell", position: "right" },
  { key: "audit", accent: "#3b82f6", icon: "audit", position: "bottomRight" },
  { key: "package", accent: "#22c55e", icon: "package", position: "bottomLeft" },
  { key: "lock", accent: "#8b5cf6", icon: "lock", position: "left" },
];

const artifactFeatureScanLogLines = [
  "09:41:12 harbor-core :: artifact pushed repo=team-prod/api tag=1.8.4",
  "09:41:13 trivy-adapter :: analysis started repository=team-prod/api",
  "09:41:15 trivy-adapter :: package=openssl severity=HIGH cve=CVE-2025-1287",
  "09:41:16 trivy-adapter :: package=glibc severity=MEDIUM cve=CVE-2025-0941",
  "09:41:17 harbor-core :: scan summary critical=0 high=1 medium=2 low=5",
  "09:41:18 policy-engine :: project=team-prod rule=block-critical result=pass",
  "09:41:19 policy-engine :: project=team-prod rule=warn-high result=warning",
  "09:41:20 harbor-webhook :: event=SCAN_COMPLETED target=slack status=delivered",
  "09:41:21 harbor-core :: signature status=verified cosign=true",
  "09:41:22 harbor-ui :: repository health updated visibility=green",
  "09:41:23 harbor-audit :: action=scan.read actor=maintainer@team-prod",
  "09:41:24 harbor-core :: artifact ready for promotion repo=team-prod/api",
] as const;

export {
  artifactFeatureBenefitMeta,
  artifactFeatureHeroBadgeMeta,
  artifactFeatureScanLogLines,
};
