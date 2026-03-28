import type { LucideIcon } from "lucide-react";

type PhaseKey =
  | "trigger"
  | "pipeline"
  | "gitops"
  | "argocd"
  | "domain"
  | "rollback";

type MainNodeId = Exclude<PhaseKey, "rollback">;

type MainNode = {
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

type SupportNode = {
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

type HowItWorksCopy = {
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

type FlowNodeGraphicProps = {
  title: string;
  Icon: LucideIcon;
  imageSrc?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  iconSize: number;
};

type FlowConnectorProps = {
  d: string;
  active: boolean;
  accent: string;
  dashed?: boolean;
};

type BaseFlowDiagramProps = {
  activePhase: PhaseKey;
  inView: boolean;
  copy: HowItWorksCopy;
  mainNodes: MainNode[];
  supportNodes: SupportNode[];
};

type DesktopFlowDiagramProps = BaseFlowDiagramProps;

type MobileFlowDiagramProps = BaseFlowDiagramProps & {
  singleColumnSupport: boolean;
};

export type {
  BaseFlowDiagramProps,
  DesktopFlowDiagramProps,
  FlowConnectorProps,
  FlowNodeGraphicProps,
  HowItWorksCopy,
  MainNode,
  MainNodeId,
  MobileFlowDiagramProps,
  PhaseKey,
  SupportNode,
};
