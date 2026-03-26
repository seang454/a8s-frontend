import type { LucideIcon } from "lucide-react";

export type PhaseKey =
  | "trigger"
  | "pipeline"
  | "gitops"
  | "argocd"
  | "domain"
  | "rollback";

export type MainNodeId = Exclude<PhaseKey, "rollback">;

export type MainNode = {
  id: MainNodeId;
  title: string;
  Icon: LucideIcon;
  color: string;
  imageSrc?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type SupportNode = {
  id: string;
  title: string;
  Icon: LucideIcon;
  color: string;
  imageSrc?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  x: number;
  y: number;
  size: number;
  activatesAt: PhaseKey;
};

export type HowItWorksCopy = {
  eyebrow: string;
  title: string;
  boardEyebrow: string;
  boardTitle: string;
  rollbackTitleDesktop: string;
  rollbackTitleMobile: string;
  rollbackPreview: string;
  activePrefix: string;
  flowFallback: string;
  deliveryLines: string[];
  nodes: {
    trigger: string;
    pipeline: string;
    gitops: string;
    argocd: string;
    domain: string;
  };
  supportNodes: {
    detect: string;
    dockerfile: string;
    scan: string;
    versions: string;
  };
};

export type FlowNodeGraphicProps = {
  title: string;
  Icon: LucideIcon;
  imageSrc?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  iconSize: number;
};

export type FlowConnectorProps = {
  d: string;
  active: boolean;
  accent: string;
  dashed?: boolean;
};

export type BaseFlowDiagramProps = {
  activePhase: PhaseKey;
  inView: boolean;
  copy: HowItWorksCopy;
  mainNodes: MainNode[];
  supportNodes: SupportNode[];
};

export type DesktopFlowDiagramProps = BaseFlowDiagramProps;

export type MobileFlowDiagramProps = BaseFlowDiagramProps & {
  singleColumnSupport: boolean;
};
