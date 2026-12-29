export type SecuritySeverity = "Critical" | "High" | "Medium" | "Low" | "Info";

export type SecurityFindingStatus =
  | "ACTIVE"
  | "VERIFIED"
  | "MITIGATED"
  | "FALSE_POSITIVE"
  | "RISK_ACCEPTED";

export type SecurityReportTab =
  | "overview"
  | "vulnerabilities"
  | "dependencies"
  | "scans"
  | "risk-export";

export interface SecurityOverviewSummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
  info: number;
  active: number;
  mitigated: number;
  riskAccepted: number;
  falsePositive: number;
  slaBreached: number;
  fixAvailable: number;
}

export interface SecurityServiceBreakdown {
  serviceName: string;
  grade: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
  active: number;
  mitigated: number;
  slaBreached: number;
}

export interface MonthlySeverityPoint {
  month: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface SecurityOverviewResponse {
  configured: boolean;
  hasData: boolean;
  message?: string;
  productId?: number;
  productName?: string;
  grade: string;
  activeEngagements: number;
  summary: SecurityOverviewSummary;
  last7Days: {
    opened: number;
    closed: number;
    riskAccepted: number;
  };
  monthlyTrend: MonthlySeverityPoint[];
  services: SecurityServiceBreakdown[];
  lastUpdatedAt?: string;
}

export interface SecurityFindingNote {
  id: number;
  entry: string;
  date: string;
  author: string;
}

export interface SecurityFinding {
  id: number;
  title: string;
  severity: SecuritySeverity;
  status: SecurityFindingStatus;
  cve: string;
  cwe?: number | null;
  cvssv3Score?: number | null;
  cvssv3?: string;
  componentName: string;
  componentVersion: string;
  fixVersion: string;
  filePath: string;
  serviceName: string;
  versionLabel?: string;
  date: string;
  slaExpirationDate?: string;
  slaDaysRemaining?: number | null;
  slaBreached: boolean;
  active: boolean;
  verified: boolean;
  mitigated: boolean;
  falsePositive: boolean;
  riskAccepted: boolean;
  description?: string;
  impact?: string;
  mitigation?: string;
  references?: string;
  stepsToReproduce?: string;
  line?: number | null;
  notes?: SecurityFindingNote[];
}

export interface SecurityFindingsResponse {
  configured: boolean;
  hasData: boolean;
  message?: string;
  total: number;
  page: number;
  pageSize: number;
  findings: SecurityFinding[];
  facets: {
    severities: Record<string, number>;
    statuses: Record<string, number>;
    services: Record<string, number>;
    versions?: Record<string, number>;
  };
}

export interface DependencyRiskRow {
  componentName: string;
  componentVersion: string;
  fixVersion: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
  total: number;
  services: string[];
  cves: string[];
}

export interface SecurityDependenciesResponse {
  configured: boolean;
  hasData: boolean;
  totalPackages: number;
  dependencies: DependencyRiskRow[];
}

export interface SecurityScanRecord {
  id: number;
  serviceName: string;
  title: string;
  version: string;
  buildId: string;
  commitHash: string;
  scannedAt: string;
  createdCount: number;
  closedCount: number;
  reactivatedCount: number;
}

export interface SecurityScansResponse {
  configured: boolean;
  hasData: boolean;
  scans: SecurityScanRecord[];
}

export interface RiskAcceptanceRecord {
  id: number;
  name: string;
  serviceName: string;
  decisionDetails: string;
  recommendationDetails: string;
  created: string;
  expirationDate: string;
  reactivateExpired: boolean;
  findingCount: number;
}

export interface SecurityRiskAcceptancesResponse {
  configured: boolean;
  hasData: boolean;
  riskAcceptances: RiskAcceptanceRecord[];
}

export interface SignedImageServiceInfo {
  serviceName: string;
  signed: boolean;
  tag: string;
  digest: string;
}

export interface SecurityPostureResponse {
  workspaceNamespace: string;
  projectName: string;
  addonState?: {
    status: "NOT_INSTALLED" | "REQUESTED" | "DECLINED" | "INSTALLING" | "INSTALLED_HIDDEN" | "ACTIVE" | "FAILED" | string;
    clientVisible: boolean;
    clusterId?: string;
    clusterName?: string;
    requestedAt?: string;
    installedAt?: string;
    declinedReason?: string;
    declinedBy?: string;
    declinedAt?: string;
    /** After a refusal: when the user may ask again. Empty when that is now. */
    requestAgainAt?: string;
  };
  signedImages: {
    configured: boolean;
    signedCount: number;
    totalServices: number;
    services: Record<string, SignedImageServiceInfo>;
  };
  policyCompliance: {
    configured: boolean;
    visibleToClient?: boolean;
    namespace: string;
    clusterName?: string;
    enforcementMode: string;
    passCount: number;
    failCount: number;
    warnCount: number;
    policies: Array<{
      name?: string;
      status?: string;
      message?: string;
      severity?: string;
    }>;
    updatedAt?: string;
  };
}
