export type CodeQualityDetailTabId =
  | "overview"
  | "issues"
  | "hotspots"
  | "code"
  | "measures"
  | "activity";

export type QualityPerspective = "overall" | "new";

export interface CodeQualityComponentSummary {
  key: string;
  name: string;
  visibility?: string;
  lastAnalysisDate?: string | null;
  tags?: string[];
  measures: Record<string, string>;
}

export interface ComponentsListResponse {
  configured?: boolean;
  available?: boolean;
  total?: number;
  components?: CodeQualityComponentSummary[];
  message?: string;
}

export interface QualityGateCondition {
  status: string;
  metricKey: string;
  comparator?: string;
  errorThreshold?: string;
  actualValue?: string;
}

export interface OverviewResponse {
  available?: boolean;
  componentKey?: string;
  qualityGate?: {
    status?: string;
    conditions?: QualityGateCondition[];
  };
  measures?: Record<string, string>;
  period?: {
    mode?: string;
    date?: string;
    parameter?: string;
  };
  navigation?: {
    name?: string;
    key?: string;
    version?: string;
    analysisDate?: string;
    branch?: string;
    qualityGate?: { name?: string };
    qualityProfiles?: Array<{ key?: string; name?: string; language?: string }>;
  };
  lastAnalysis?: {
    id?: string;
    status?: string;
    submittedAt?: string;
    executedAt?: string;
    warnings?: string[];
    hasScannerContext?: boolean;
  };
  message?: string;
}

export interface IssueImpact {
  softwareQuality: string;
  severity: string;
}

export interface IssueLocation {
  component?: string;
  textRange?: {
    startLine: number;
    endLine: number;
    startOffset?: number;
    endOffset?: number;
  };
  msg?: string;
}

export interface IssueFlow {
  locations?: IssueLocation[];
}

export interface CodeQualityIssue {
  key: string;
  rule: string;
  severity?: string;
  component: string;
  project?: string;
  line?: number;
  textRange?: {
    startLine: number;
    endLine: number;
    startOffset?: number;
    endOffset?: number;
  };
  flows?: IssueFlow[];
  status?: string;
  issueStatus?: string;
  message: string;
  effort?: string;
  debt?: string;
  author?: string;
  assignee?: string;
  tags?: string[];
  creationDate?: string;
  updateDate?: string;
  type?: string;
  scope?: string;
  cleanCodeAttribute?: string;
  cleanCodeAttributeCategory?: string;
  impacts?: IssueImpact[];
  comments?: Array<{
    key: string;
    login?: string;
    htmlText?: string;
    markdown?: string;
    createdAt?: string;
  }>;
}

export interface FacetValue {
  val: string;
  count: number;
}

export interface IssueFacet {
  property: string;
  values: FacetValue[];
}

export interface IssuesSearchResponse {
  available?: boolean;
  total?: number;
  effortTotal?: number;
  paging?: { pageIndex: number; pageSize: number; total: number };
  issues?: CodeQualityIssue[];
  components?: Array<{
    key: string;
    name?: string;
    longName?: string;
    path?: string;
    qualifier?: string;
  }>;
  rules?: Array<{
    key: string;
    name: string;
    lang?: string;
    langName?: string;
  }>;
  facets?: IssueFacet[];
  message?: string;
}

export interface SourceLine {
  line: number;
  code: string;
  scmRevision?: string;
  scmAuthor?: string;
  scmDate?: string;
  duplicated?: boolean;
  lineHits?: number;
  conditions?: number;
  coveredConditions?: number;
  isNew?: boolean;
}

export interface RuleDetailsResponse {
  available?: boolean;
  rule?: {
    key: string;
    name: string;
    lang?: string;
    langName?: string;
    severity?: string;
    type?: string;
    htmlDesc?: string;
    mdDesc?: string;
    tags?: string[];
    sysTags?: string[];
    cleanCodeAttribute?: string;
    cleanCodeAttributeCategory?: string;
    impacts?: IssueImpact[];
    descriptionSections?: Array<{
      key: string;
      content: string;
      context?: { key?: string; displayName?: string };
    }>;
  };
  message?: string;
}

export interface SecurityHotspot {
  key: string;
  component: string;
  project?: string;
  securityCategory?: string;
  vulnerabilityProbability?: "HIGH" | "MEDIUM" | "LOW" | string;
  status?: string;
  resolution?: string;
  line?: number;
  message: string;
  assignee?: string;
  author?: string;
  creationDate?: string;
  updateDate?: string;
  ruleKey?: string;
}

export interface HotspotDetailResponse {
  available?: boolean;
  hotspot?: SecurityHotspot & {
    component?: { key?: string; path?: string; name?: string };
    rule?: {
      key?: string;
      name?: string;
      securityCategory?: string;
      vulnerabilityProbability?: string;
      riskDescription?: string;
      vulnerabilityDescription?: string;
      fixRecommendations?: string;
    };
    comment?: Array<{
      key: string;
      login?: string;
      htmlText?: string;
      createdAt?: string;
    }>;
  };
  message?: string;
}

export interface TreeComponentNode {
  key: string;
  name: string;
  qualifier: string;
  path?: string;
  language?: string;
  measures?: Array<{
    metric: string;
    value?: string;
    period?: { value?: string };
  }>;
}

export interface CodeTreeResponse {
  available?: boolean;
  paging?: { pageIndex: number; pageSize: number; total: number };
  baseComponent?: TreeComponentNode;
  components?: TreeComponentNode[];
  message?: string;
}

export interface ActivityResponse {
  available?: boolean;
  analyses?: Array<{
    key: string;
    date: string;
    projectVersion?: string;
    revision?: string;
    events?: Array<{
      key: string;
      category: string;
      name: string;
      description?: string;
    }>;
  }>;
  measures?: Array<{
    metric: string;
    history: Array<{ date: string; value?: string }>;
  }>;
  message?: string;
}

export interface DrilldownIntent {
  tab: CodeQualityDetailTabId;
  issueFilters?: Record<string, string>;
  measureDomain?: string;
  measureMetric?: string;
  fileKey?: string;
}
