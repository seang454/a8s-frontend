import {
  Cpu,
  Database,
  FileCode,
  GitBranch,
  GitPullRequest,
  Globe,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import { brandColors } from "@/styles/colors";
import type { HowItWorksCopy, MainNode, PhaseKey, SupportNode } from "@/types/howItWorks";

export const BOARD_WIDTH = 1320;
export const BOARD_HEIGHT = 640;
export const MAIN_NODE_WIDTH = 196;
export const GITOPS_NODE_WIDTH = 212;
export const MAIN_NODE_HEIGHT = 88;
export const DOMAIN_NODE_WIDTH = 228;
export const SUPPORT_NODE_SIZE = 78;
export const SUPPORT_NODE_WIDTH = 112;
export const ROLLBACK_NODE_WIDTH = 220;
export const ROLLBACK_NODE_HEIGHT = 92;
export const DELIVERY_NODE_WIDTH = 196;
export const DELIVERY_NODE_HEIGHT = 78;

export const phaseOrder: PhaseKey[] = [
  "trigger",
  "pipeline",
  "gitops",
  "argocd",
  "domain",
  "rollback",
];

export function getMainNodes(copy: HowItWorksCopy["nodes"]): MainNode[] {
  return [
    {
      id: "trigger",
      title: copy.trigger,
      Icon: GitBranch,
      color: "#60a5fa",
      imageSrc: "/how_it_work/GitHub_light_dark/GitHub_dark.svg",
      imageAlt: "GitHub",
      imageWidth: 24,
      imageHeight: 24,
      x: 50,
      y: 150,
      width: MAIN_NODE_WIDTH,
      height: MAIN_NODE_HEIGHT,
    },
    {
      id: "pipeline",
      title: copy.pipeline,
      Icon: Cpu,
      color: brandColors.primary,
      imageSrc: "/how_it_work/jenkins-svgrepo-com.svg",
      imageAlt: "Jenkins",
      imageWidth: 24,
      imageHeight: 24,
      x: 294,
      y: 150,
      width: MAIN_NODE_WIDTH,
      height: MAIN_NODE_HEIGHT,
    },
    {
      id: "gitops",
      title: copy.gitops,
      Icon: GitPullRequest,
      color: "#a78bfa",
      imageSrc: "/how_it_work/git.svg",
      imageAlt: "Git",
      imageWidth: 24,
      imageHeight: 24,
      x: 538,
      y: 150,
      width: GITOPS_NODE_WIDTH,
      height: MAIN_NODE_HEIGHT,
    },
    {
      id: "argocd",
      title: copy.argocd,
      Icon: Rocket,
      color: brandColors.secondary,
      imageSrc: "/how_it_work/argo-cd.svg",
      imageAlt: "Argo CD",
      imageWidth: 28,
      imageHeight: 28,
      x: 798,
      y: 150,
      width: MAIN_NODE_WIDTH,
      height: MAIN_NODE_HEIGHT,
    },
    {
      id: "domain",
      title: copy.domain,
      Icon: Globe,
      color: "#2dd4bf",
      imageSrc: "/how_it_work/cloudflare.svg",
      imageAlt: "Cloudflare",
      imageWidth: 30,
      imageHeight: 22,
      x: 1042,
      y: 150,
      width: DOMAIN_NODE_WIDTH,
      height: MAIN_NODE_HEIGHT,
    },
  ];
}

export function getSupportNodes(copy: HowItWorksCopy["supportNodes"]): SupportNode[] {
  return [
    {
      id: "detect",
      title: copy.detect,
      Icon: Cpu,
      color: "#34d399",
      x: 318,
      y: 380,
      size: SUPPORT_NODE_SIZE,
      activatesAt: "pipeline",
    },
    {
      id: "dockerfile",
      title: copy.dockerfile,
      Icon: FileCode,
      color: "#f59e0b",
      imageSrc: "/how_it_work/docker.svg",
      imageAlt: "Docker",
      imageWidth: 28,
      imageHeight: 28,
      x: 438,
      y: 380,
      size: SUPPORT_NODE_SIZE,
      activatesAt: "pipeline",
    },
    {
      id: "scan",
      title: copy.scan,
      Icon: ShieldCheck,
      color: brandColors.primary,
      imageSrc: "/how_it_work/trivy.png",
      imageAlt: "Trivy",
      imageWidth: 32,
      imageHeight: 32,
      x: 558,
      y: 380,
      size: SUPPORT_NODE_SIZE,
      activatesAt: "pipeline",
    },
    {
      id: "versions",
      title: copy.versions,
      Icon: Database,
      color: "#c084fc",
      imageSrc: "/how_it_work/gohabor.png",
      imageAlt: "Harbor",
      imageWidth: 34,
      imageHeight: 34,
      x: 696,
      y: 380,
      size: SUPPORT_NODE_SIZE,
      activatesAt: "gitops",
    },
  ];
}

export function toPercent(value: number, total: number) {
  return `${(value / total) * 100}%`;
}

export function phaseIndex(phase: PhaseKey) {
  return phaseOrder.indexOf(phase);
}

export function isPhaseActive(activePhase: PhaseKey, phase: PhaseKey) {
  return activePhase === phase;
}

export function isPhaseDone(activePhase: PhaseKey, phase: PhaseKey) {
  return phaseIndex(activePhase) > phaseIndex(phase);
}

export function isPhaseReached(activePhase: PhaseKey, phase: PhaseKey) {
  return phaseIndex(activePhase) >= phaseIndex(phase);
}

export function isPathActive(activePhase: PhaseKey, phase: PhaseKey) {
  if (phase === "rollback") {
    return activePhase === "rollback";
  }
  return phaseIndex(activePhase) > phaseIndex(phase);
}
