import type {
  ArtifactFeatureBenefitKey,
  ArtifactFeatureDeployCardKey,
  ArtifactFeatureIntegrationsPanelKey,
} from "@/types/artifactFeature";

type ArtifactFeatureBenefitMeta = {
  key: ArtifactFeatureBenefitKey;
  accent: string;
};

type ArtifactFeatureScanSeverityMeta = {
  label: string;
  count: string;
  accent: string;
};

type ArtifactFeatureScanReportRow = {
  cve: string;
  packageName: string;
  severity: string;
  score: string;
  accent: string;
};

type ArtifactFeatureDeployCardMeta = {
  key: ArtifactFeatureDeployCardKey;
  accent: string;
};

type ArtifactFeatureIntegrationsPanelMeta = {
  key: ArtifactFeatureIntegrationsPanelKey;
  accent: string;
};

type ArtifactFeatureRegistryTarget = {
  label: string;
  location: string;
  status: string;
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

const artifactFeatureDeployCardMeta: ArtifactFeatureDeployCardMeta[] = [
  { key: "deploy", accent: "#ff6a22" },
  { key: "rollback", accent: "#fb7185" },
  { key: "external", accent: "#3b82f6" },
];

const artifactFeatureIntegrationsPanelMeta: ArtifactFeatureIntegrationsPanelMeta[] = [
  { key: "registry", accent: "#ff6a22" },
  { key: "metadata", accent: "#3b82f6" },
];

const artifactFeatureRegistryTargets: ArtifactFeatureRegistryTarget[] = [
  {
    label: "Harbor primary",
    location: "team-prod / api-service",
    status: "Synced",
    accent: "#4ade80",
  },
  {
    label: "External target",
    location: "registry.team.example.com",
    status: "Connected",
    accent: "#60a5fa",
  },
  {
    label: "Helm charts",
    location: "artifact://charts/team-prod",
    status: "Ready",
    accent: "#f6c453",
  },
];

const artifactFeatureHeroBadgeMeta: ArtifactFeatureHeroBadgeMeta[] = [
  { key: "shield", accent: "#ff6a22", icon: "shield", position: "topLeft" },
  { key: "bug", accent: "#ef4444", icon: "bug", position: "topRight" },
  { key: "bell", accent: "#f59e0b", icon: "bell", position: "right" },
  { key: "audit", accent: "#3b82f6", icon: "audit", position: "bottomRight" },
  { key: "package", accent: "#22c55e", icon: "package", position: "bottomLeft" },
  { key: "lock", accent: "#5f7f98", icon: "lock", position: "left" },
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

const artifactFeatureScanSeverityMeta: ArtifactFeatureScanSeverityMeta[] = [
  { label: "critical", count: "2", accent: "#f28b94" },
  { label: "high", count: "5", accent: "#fb7185" },
  { label: "medium", count: "11", accent: "#f6c453" },
  { label: "low", count: "3", accent: "#60a5fa" },
  { label: "negligible", count: "0", accent: "#4ade80" },
];

const artifactFeatureScanReportRows: ArtifactFeatureScanReportRow[] = [
  {
    cve: "CVE-2024-45490",
    packageName: "libexpat 2.5.0",
    severity: "CRITICAL",
    score: "9.8",
    accent: "#f28b94",
  },
  {
    cve: "CVE-2024-41110",
    packageName: "moby 24.0.5",
    severity: "CRITICAL",
    score: "9.9",
    accent: "#f28b94",
  },
  {
    cve: "CVE-2024-28182",
    packageName: "nghttp2 1.51.0",
    severity: "HIGH",
    score: "7.5",
    accent: "#fb7185",
  },
  {
    cve: "CVE-2024-26462",
    packageName: "krb5-libs 1.20.1",
    severity: "HIGH",
    score: "7.5",
    accent: "#fb7185",
  },
  {
    cve: "CVE-2023-52425",
    packageName: "libexpat 2.5.0",
    severity: "HIGH",
    score: "7.5",
    accent: "#fb7185",
  },
  {
    cve: "CVE-2023-38545",
    packageName: "curl 8.4.0",
    severity: "MEDIUM",
    score: "5.3",
    accent: "#f6c453",
  },
  {
    cve: "CVE-2023-0464",
    packageName: "openssl 3.1.4",
    severity: "MEDIUM",
    score: "5.9",
    accent: "#f6c453",
  },
];

export {
  artifactFeatureBenefitMeta,
  artifactFeatureDeployCardMeta,
  artifactFeatureHeroBadgeMeta,
  artifactFeatureIntegrationsPanelMeta,
  artifactFeatureRegistryTargets,
  artifactFeatureScanLogLines,
  artifactFeatureScanReportRows,
  artifactFeatureScanSeverityMeta,
};
