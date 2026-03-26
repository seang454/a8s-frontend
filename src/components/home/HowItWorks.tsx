import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import {
  CheckCircle2,
  Cpu,
  Database,
  FileCode,
  GitBranch,
  GitPullRequest,
  Globe,
  RefreshCcw,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import { useInView } from "../../hooks/useInView";
import { useHomeI18n } from "@/hooks/useHomeI18n";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  mixWithTransparent,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";

const BOARD_WIDTH = 1320;
const BOARD_HEIGHT = 640;
const MAIN_NODE_WIDTH = 196;
const GITOPS_NODE_WIDTH = 212;
const MAIN_NODE_HEIGHT = 88;
const DOMAIN_NODE_WIDTH = 228;
const SUPPORT_NODE_SIZE = 78;
const SUPPORT_NODE_WIDTH = 112;
const ROLLBACK_NODE_WIDTH = 220;
const ROLLBACK_NODE_HEIGHT = 92;
const DELIVERY_NODE_WIDTH = 196;
const DELIVERY_NODE_HEIGHT = 78;

const phaseOrder = [
  "trigger",
  "pipeline",
  "gitops",
  "argocd",
  "domain",
  "rollback",
] as const;

type PhaseKey = (typeof phaseOrder)[number];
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

function getMainNodes(copy: HowItWorksCopy["nodes"]): MainNode[] {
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
      x: 72,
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
      x: 316,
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
      x: 560,
      y: 150,
      width: GITOPS_NODE_WIDTH,
      height: MAIN_NODE_HEIGHT,
    },
    {
      id: "argocd",
      title: copy.argocd,
      Icon: Rocket,
      color: brandColors.secondary,
      imageSrc: "/how_it_work/Argo%20CD.svg",
      imageAlt: "Argo CD",
      imageWidth: 28,
      imageHeight: 28,
      x: 820,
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
      x: 1064,
      y: 150,
      width: DOMAIN_NODE_WIDTH,
      height: MAIN_NODE_HEIGHT,
    },
  ];
}

function getSupportNodes(copy: HowItWorksCopy["supportNodes"]): SupportNode[] {
  return [
    {
      id: "detect",
      title: copy.detect,
      Icon: Cpu,
      color: "#34d399",
      x: 340,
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
      x: 460,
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
      x: 580,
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
      x: 718,
      y: 380,
      size: SUPPORT_NODE_SIZE,
      activatesAt: "gitops",
    },
  ];
}

function FlowNodeGraphic({
  title,
  Icon,
  imageSrc,
  imageAlt,
  imageWidth,
  imageHeight,
  iconSize,
}: {
  title: string;
  Icon: LucideIcon;
  imageSrc?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  iconSize: number;
}) {
  if (imageSrc) {
    return (
      <Image
        src={imageSrc}
        alt={imageAlt ?? title}
        width={imageWidth ?? iconSize}
        height={imageHeight ?? iconSize}
        style={{
          width: imageWidth ?? iconSize,
          height: imageHeight ?? iconSize,
          objectFit: "contain",
        }}
      />
    );
  }

  return <Icon size={iconSize} />;
}

function toPercent(value: number, total: number) {
  return `${(value / total) * 100}%`;
}

function phaseIndex(phase: PhaseKey) {
  return phaseOrder.indexOf(phase);
}

function isPhaseActive(activePhase: PhaseKey, phase: PhaseKey) {
  return activePhase === phase;
}

function isPhaseDone(activePhase: PhaseKey, phase: PhaseKey) {
  return phaseIndex(activePhase) > phaseIndex(phase);
}

function isPathActive(activePhase: PhaseKey, phase: PhaseKey) {
  return phaseIndex(activePhase) >= phaseIndex(phase);
}

function FlowConnector({
  d,
  active,
  accent,
  dashed = false,
}: {
  d: string;
  active: boolean;
  accent: string;
  dashed?: boolean;
}) {
  return (
    <>
      <path
        d={d}
        fill="none"
        stroke={withThemeOpacity("text", dashed ? 0.12 : 0.16)}
        strokeWidth={dashed ? 2.1 : 3}
        strokeDasharray={dashed ? "6 8" : undefined}
        markerEnd="url(#a8s-flow-arrow)"
        strokeLinecap="round"
      />
      {active && (
        <path
          d={d}
          fill="none"
          stroke={accent}
          strokeWidth={dashed ? 2.6 : 3.6}
          strokeDasharray={dashed ? "24 120" : "32 180"}
          strokeDashoffset={220}
          strokeLinecap="round"
          style={{ animation: "flow-stroke 4.8s linear infinite" }}
        />
      )}
    </>
  );
}

function DesktopFlowDiagram({
  activePhase,
  inView,
  copy,
  mainNodes,
  supportNodes,
}: {
  activePhase: PhaseKey;
  inView: boolean;
  copy: HowItWorksCopy;
  mainNodes: MainNode[];
  supportNodes: SupportNode[];
}) {
  const rollbackActive = activePhase === "rollback";
  const deliveryActive = activePhase === "domain";
  const deliveryComplete = phaseIndex(activePhase) > phaseIndex("domain");
  const triggerNode = mainNodes[0];
  const pipelineNode = mainNodes[1];
  const gitopsNode = mainNodes[2];
  const argocdNode = mainNodes[3];
  const domainNode = mainNodes[4];
  const detectNode = supportNodes[0];
  const dockerfileNode = supportNodes[1];
  const scanNode = supportNodes[2];
  const versionsNode = supportNodes[3];
  const deliveryNode = {
    x: 1086,
    y: 494,
    width: DELIVERY_NODE_WIDTH,
    height: DELIVERY_NODE_HEIGHT,
  };
  const rollbackNode = {
    x: 792,
    y: 494,
    width: ROLLBACK_NODE_WIDTH,
    height: ROLLBACK_NODE_HEIGHT,
  };

  const triggerExitX = triggerNode.x + triggerNode.width;
  const pipelineEntryX = pipelineNode.x;
  const pipelineExitX = pipelineNode.x + pipelineNode.width;
  const gitopsEntryX = gitopsNode.x;
  const gitopsExitX = gitopsNode.x + gitopsNode.width;
  const argocdEntryX = argocdNode.x;
  const argocdExitX = argocdNode.x + argocdNode.width;
  const domainEntryX = domainNode.x;

  const triggerCenterY = triggerNode.y + triggerNode.height / 2;
  const pipelineCenterY = pipelineNode.y + pipelineNode.height / 2;
  const gitopsCenterY = gitopsNode.y + gitopsNode.height / 2;
  const argocdCenterY = argocdNode.y + argocdNode.height / 2;
  const domainCenterY = domainNode.y + domainNode.height / 2;
  const pipelineBottomY = pipelineNode.y + pipelineNode.height;
  const gitopsBottomY = gitopsNode.y + gitopsNode.height;
  const argocdBottomY = argocdNode.y + argocdNode.height;
  const domainBottomY = domainNode.y + domainNode.height;
  const argocdCenterX = argocdNode.x + argocdNode.width / 2;
  const domainCenterX = domainNode.x + domainNode.width / 2;
  const deliveryCenterX = deliveryNode.x + deliveryNode.width / 2;
  const rollbackCenterX = rollbackNode.x + rollbackNode.width / 2;
  const detectTopY = detectNode.y - detectNode.size / 2;
  const dockerfileTopY = dockerfileNode.y - dockerfileNode.size / 2;
  const scanTopY = scanNode.y - scanNode.size / 2;
  const versionsTopY = versionsNode.y - versionsNode.size / 2;

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: `${BOARD_WIDTH} / ${BOARD_HEIGHT}`,
      }}
    >
      <svg
        viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      >
        <defs>
          <marker
            id="a8s-flow-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path
              d="M2 1L8 5L2 9"
              fill="none"
              stroke="context-stroke"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
        </defs>

        <FlowConnector
          d={`M ${triggerExitX} ${triggerCenterY} C ${triggerExitX + 18} ${triggerCenterY}, ${
            pipelineEntryX - 18
          } ${pipelineCenterY}, ${pipelineEntryX} ${pipelineCenterY}`}
          active={isPathActive(activePhase, "trigger")}
          accent={withBrandOpacity("primary", 0.82)}
        />
        <FlowConnector
          d={`M ${pipelineExitX} ${pipelineCenterY} C ${pipelineExitX + 18} ${pipelineCenterY}, ${
            gitopsEntryX - 18
          } ${gitopsCenterY}, ${gitopsEntryX} ${gitopsCenterY}`}
          active={isPathActive(activePhase, "pipeline")}
          accent={withBrandOpacity("primary", 0.82)}
        />
        <FlowConnector
          d={`M ${gitopsExitX} ${gitopsCenterY} C ${gitopsExitX + 18} ${gitopsCenterY}, ${
            argocdEntryX - 18
          } ${argocdCenterY}, ${argocdEntryX} ${argocdCenterY}`}
          active={isPathActive(activePhase, "gitops")}
          accent={withBrandOpacity("primary", 0.82)}
        />
        <FlowConnector
          d={`M ${argocdExitX} ${argocdCenterY} C ${argocdExitX + 16} ${argocdCenterY}, ${
            domainEntryX - 16
          } ${domainCenterY}, ${domainEntryX} ${domainCenterY}`}
          active={isPathActive(activePhase, "argocd")}
          accent={withBrandOpacity("primary", 0.82)}
        />
        <FlowConnector
          d={`M ${domainCenterX} ${domainBottomY} C ${domainCenterX} ${domainBottomY + 58}, ${
            deliveryCenterX
          } ${deliveryNode.y - 36}, ${deliveryCenterX} ${deliveryNode.y}`}
          active={isPathActive(activePhase, "domain")}
          accent={mixWithTransparent("#2dd4bf", 0.9)}
          dashed
        />

        <FlowConnector
          d={`M ${pipelineNode.x + 26} ${pipelineBottomY} C ${pipelineNode.x + 20} ${
            pipelineBottomY + 34
          }, ${detectNode.x} ${detectTopY - 24}, ${detectNode.x} ${detectTopY}`}
          active={isPathActive(activePhase, "pipeline")}
          accent={mixWithTransparent("#34d399", 0.92)}
          dashed
        />
        <FlowConnector
          d={`M ${pipelineNode.x + pipelineNode.width / 2} ${pipelineBottomY} C ${
            pipelineNode.x + pipelineNode.width / 2
          } ${pipelineBottomY + 36}, ${dockerfileNode.x} ${dockerfileTopY - 22}, ${
            dockerfileNode.x
          } ${dockerfileTopY}`}
          active={isPathActive(activePhase, "pipeline")}
          accent={mixWithTransparent("#f59e0b", 0.92)}
          dashed
        />
        <FlowConnector
          d={`M ${pipelineNode.x + pipelineNode.width - 26} ${pipelineBottomY} C ${
            pipelineNode.x + pipelineNode.width - 20
          } ${pipelineBottomY + 34}, ${scanNode.x} ${scanTopY - 24}, ${scanNode.x} ${scanTopY}`}
          active={isPathActive(activePhase, "pipeline")}
          accent={withBrandOpacity("primary", 0.82)}
          dashed
        />
        <FlowConnector
          d={`M ${gitopsNode.x + gitopsNode.width / 2} ${gitopsBottomY} C ${
            gitopsNode.x + gitopsNode.width / 2
          } ${gitopsBottomY + 38}, ${versionsNode.x} ${versionsTopY - 22}, ${versionsNode.x} ${versionsTopY}`}
          active={isPathActive(activePhase, "gitops")}
          accent={mixWithTransparent("#c084fc", 0.9)}
          dashed
        />

        <FlowConnector
          d={`M ${versionsNode.x + versionsNode.size / 2} ${versionsNode.y} C ${
            versionsNode.x + 86
          } ${versionsNode.y}, ${rollbackNode.x - 24} ${rollbackNode.y - 18}, ${rollbackNode.x} ${
            rollbackNode.y + rollbackNode.height / 2
          }`}
          active={isPathActive(activePhase, "rollback")}
          accent={withBrandOpacity("secondary", 0.76)}
          dashed
        />
        <FlowConnector
          d={`M ${rollbackCenterX} ${rollbackNode.y} C ${rollbackCenterX} ${
            rollbackNode.y - 58
          }, ${argocdCenterX} ${rollbackNode.y - 108}, ${argocdCenterX} ${argocdBottomY}`}
          active={isPathActive(activePhase, "rollback")}
          accent={withBrandOpacity("secondary", 0.76)}
          dashed
        />

      </svg>

      {mainNodes.map((node, index) => {
        const active = isPhaseActive(activePhase, node.id);
        const completed = isPhaseDone(activePhase, node.id);
        const Icon = node.Icon;

        return (
          <div
            key={node.id}
            style={{
              position: "absolute",
              left: toPercent(node.x, BOARD_WIDTH),
              top: toPercent(node.y, BOARD_HEIGHT),
              width: toPercent(node.width, BOARD_WIDTH),
              minHeight: toPercent(node.height, BOARD_HEIGHT),
              borderRadius: "var(--radius-xl)",
              padding: "14px 16px",
              background: active
                ? `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.92)} 0%, ${withThemeOpacity("surface", 0.84)} 100%)`
                : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", completed ? 0.64 : 0.48)} 0%, ${withThemeOpacity("surface", completed ? 0.26 : 0.18)} 100%)`,
              border: `1px solid ${
                active
                  ? mixWithTransparent(node.color, 0.56)
                  : completed
                  ? withBrandOpacity("primary", 0.22)
                  : withThemeOpacity("text", 0.08)
              }`,
              boxShadow: active
                ? `0 16px 30px ${withThemeOpacity("shadow", 0.14)}`
                : `0 8px 16px ${withThemeOpacity("shadow", 0.06)}`,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 12,
              opacity: inView ? 1 : 0,
              transform: inView
                ? active
                  ? "translateY(-3px)"
                  : "translateY(0)"
                : `translateY(${16 + index * 6}px)`,
              transition:
                "opacity 0.75s ease, transform 0.55s cubic-bezier(.22, 1, .36, 1), border-color 0.4s ease, box-shadow 0.4s ease, background 0.4s ease",
            }}
          >
            {active && (
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: -10,
                  borderRadius: "calc(var(--radius-xl) + 10px)",
                  background: `radial-gradient(circle at 50% 0%, ${mixWithTransparent(
                    node.color,
                    0.16,
                  )} 0%, transparent 68%)`,
                  filter: "blur(12px)",
                  opacity: 0.7,
                  animation: "flow-halo 4.6s ease-in-out infinite",
                  pointerEvents: "none",
                }}
              />
            )}

            <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div
                  style={{
                  width: 40,
                  height: 40,
                  borderRadius: "var(--radius-md)",
                  background: mixWithTransparent(node.color, active ? 0.14 : 0.08),
                  border: `1px solid ${mixWithTransparent(node.color, active ? 0.34 : 0.22)}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: node.color,
                  flexShrink: 0,
                }}
              >
                <FlowNodeGraphic
                  title={node.title}
                  Icon={Icon}
                  imageSrc={node.imageSrc}
                  imageAlt={node.imageAlt}
                  imageWidth={node.imageWidth}
                  imageHeight={node.imageHeight}
                  iconSize={18}
                />
              </div>
              <h3
                style={{
                  color: themeColors.text,
                  ...typography.bodyStrong,
                  margin: 0,
                  whiteSpace: "nowrap",
                }}
              >
                <LocalizedText text={node.title} />
              </h3>
            </div>
          </div>
        );
      })}

      {supportNodes.map((node, index) => {
        const active =
          activePhase === node.activatesAt ||
          phaseIndex(activePhase) > phaseIndex(node.activatesAt);
        const Icon = node.Icon;

        return (
          <div
            key={node.id}
            style={{
              position: "absolute",
              left: toPercent(node.x, BOARD_WIDTH),
              top: `calc(${toPercent(node.y, BOARD_HEIGHT)} - 46px)`,
              width: SUPPORT_NODE_WIDTH,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
              transform: "translateX(-50%)",
              opacity: inView ? 1 : 0,
              transition: `opacity 0.65s ease ${0.14 + index * 0.06}s`,
            }}
          >
            <div
              style={{
                width: node.size,
                height: node.size,
                borderRadius: "50%",
                background: active
                  ? `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.82)} 0%, ${withThemeOpacity("surface", 0.72)} 100%)`
                  : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.56)} 0%, ${withThemeOpacity("surface", 0.3)} 100%)`,
                border: `1px solid ${
                  active
                    ? mixWithTransparent(node.color, 0.4)
                    : withThemeOpacity("text", 0.08)
                }`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: node.color,
                boxShadow: active
                  ? `0 12px 22px ${withThemeOpacity("shadow", 0.12)}`
                  : `0 6px 12px ${withThemeOpacity("shadow", 0.06)}`,
                animation: active ? "flow-orb-float 7.8s ease-in-out infinite" : undefined,
              }}
            >
              <FlowNodeGraphic
                title={node.title}
                Icon={Icon}
                imageSrc={node.imageSrc}
                imageAlt={node.imageAlt}
                imageWidth={node.imageWidth}
                imageHeight={node.imageHeight}
                iconSize={24}
              />
            </div>
            <div style={{ textAlign: "center" }}>
              <p
                style={{
                  color: themeColors.text,
                  ...typography.caption,
                  fontWeight: fontWeights.bold,
                  margin: 0,
                }}
              >
                <LocalizedText text={node.title} />
              </p>
            </div>
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: toPercent(rollbackNode.x, BOARD_WIDTH),
          top: toPercent(rollbackNode.y, BOARD_HEIGHT),
          width: toPercent(rollbackNode.width, BOARD_WIDTH),
          minHeight: toPercent(rollbackNode.height, BOARD_HEIGHT),
          borderRadius: "var(--radius-xl)",
          padding: "14px 16px",
          background: rollbackActive
            ? `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.9)} 0%, ${withThemeOpacity("surface", 0.8)} 100%)`
            : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.5)} 0%, ${withThemeOpacity("surface", 0.22)} 100%)`,
          border: `1px dashed ${
            rollbackActive
              ? withBrandOpacity("secondary", 0.46)
              : withThemeOpacity("text", 0.1)
          }`,
          boxShadow: rollbackActive
            ? `0 14px 26px ${withThemeOpacity("shadow", 0.12)}`
            : `0 6px 14px ${withThemeOpacity("shadow", 0.05)}`,
          opacity: inView ? 1 : 0,
          transform: inView
            ? rollbackActive
              ? "translateY(-3px)"
              : "translateY(0)"
            : "translateY(18px)",
          transition:
            "opacity 0.65s ease 0.28s, transform 0.35s ease, border-color 0.3s ease, box-shadow 0.3s ease",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: "var(--radius-md)",
              background: mixWithTransparent(brandColors.secondary, 0.1),
              border: `1px solid ${withBrandOpacity("secondary", 0.24)}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: brandColors.secondary,
              flexShrink: 0,
            }}
          >
            <RefreshCcw size={18} />
          </div>

          <div>
            <h3
              style={{
                color: themeColors.text,
                ...typography.bodyStrong,
                margin: 0,
              }}
            >
              <LocalizedText text={copy.rollbackTitleDesktop} />
            </h3>
          </div>
        </div>

      </div>

      <div
        style={{
          position: "absolute",
          left: toPercent(deliveryNode.x, BOARD_WIDTH),
          top: toPercent(deliveryNode.y, BOARD_HEIGHT),
          width: toPercent(deliveryNode.width, BOARD_WIDTH),
          minHeight: toPercent(deliveryNode.height, BOARD_HEIGHT),
          borderRadius: "var(--radius-xl)",
          padding: "13px 15px",
          background: deliveryActive
            ? `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.9)} 0%, ${withThemeOpacity("surface", 0.8)} 100%)`
            : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", deliveryComplete ? 0.62 : 0.48)} 0%, ${withThemeOpacity("surface", deliveryComplete ? 0.24 : 0.18)} 100%)`,
          border: `1px solid ${
            deliveryActive
              ? mixWithTransparent("#2dd4bf", 0.46)
              : deliveryComplete
              ? mixWithTransparent("#2dd4bf", 0.24)
              : withThemeOpacity("text", 0.08)
          }`,
          boxShadow: deliveryActive
            ? `0 12px 24px ${withThemeOpacity("shadow", 0.11)}`
            : `0 6px 14px ${withThemeOpacity("shadow", 0.05)}`,
          opacity: inView ? 1 : 0,
          transform: inView
            ? deliveryActive
              ? "translateY(-2px)"
              : "translateY(0)"
            : "translateY(16px)",
          transition:
            "opacity 0.65s ease 0.34s, transform 0.4s ease, border-color 0.3s ease, box-shadow 0.3s ease",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: "var(--radius-md)",
              background: mixWithTransparent("#2dd4bf", 0.1),
              border: `1px solid ${mixWithTransparent("#2dd4bf", 0.22)}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#2dd4bf",
              flexShrink: 0,
            }}
          >
            <CheckCircle2 size={18} />
          </div>

          <div>
            <h3
              style={{
                color: themeColors.text,
                ...typography.bodyStrong,
                margin: 0,
                lineHeight: 1.1,
              }}
            >
              <span style={{ display: "block" }}>
                <LocalizedText text={copy.deliveryLines[0]} />
              </span>
              <span style={{ display: "block" }}>
                <LocalizedText text={copy.deliveryLines[1]} />
              </span>
            </h3>
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileFlowDiagram({
  activePhase,
  inView,
  singleColumnSupport,
  copy,
  mainNodes,
  supportNodes,
}: {
  activePhase: PhaseKey;
  inView: boolean;
  singleColumnSupport: boolean;
  copy: HowItWorksCopy;
  mainNodes: MainNode[];
  supportNodes: SupportNode[];
}) {
  const rollbackActive = activePhase === "rollback";
  const deliveryActive = activePhase === "domain";
  const deliveryComplete = phaseIndex(activePhase) > phaseIndex("domain");

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {mainNodes.map((node, index) => {
        const active = isPhaseActive(activePhase, node.id);
        const completed = isPhaseDone(activePhase, node.id);
        const Icon = node.Icon;

        return (
          <div key={node.id} style={{ position: "relative", paddingLeft: 28 }}>
            {index < mainNodes.length - 1 && (
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: 12,
                  top: 48,
                  bottom: -16,
                  width: 2,
                  borderRadius: "var(--radius-pill)",
                  background: completed
                    ? `linear-gradient(180deg, ${withBrandOpacity("primary", 0.56)} 0%, ${withBrandOpacity("secondary", 0.4)} 100%)`
                    : withThemeOpacity("text", 0.14),
                }}
              />
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "56px minmax(0, 1fr)",
                gap: 14,
                alignItems: "start",
                opacity: inView ? 1 : 0,
                transform: inView ? "translateY(0)" : "translateY(16px)",
                transition: `opacity 0.55s ease ${index * 0.05}s, transform 0.55s ease ${index * 0.05}s`,
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "var(--radius-lg)",
                  background: mixWithTransparent(node.color, active ? 0.16 : 0.08),
                  border: `1px solid ${
                    active
                      ? mixWithTransparent(node.color, 0.42)
                      : withThemeOpacity("text", 0.08)
                  }`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: node.color,
                  boxShadow: active
                    ? `0 10px 18px ${withThemeOpacity("shadow", 0.12)}`
                    : "none",
                }}
              >
                <FlowNodeGraphic
                  title={node.title}
                  Icon={Icon}
                  imageSrc={node.imageSrc}
                  imageAlt={node.imageAlt}
                  imageWidth={node.imageWidth}
                  imageHeight={node.imageHeight}
                  iconSize={22}
                />
              </div>

              <div
                style={{
                  borderRadius: "var(--radius-xl)",
                  padding: "14px 14px 13px",
                  background: active
                    ? `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.9)} 0%, ${withThemeOpacity("surface", 0.8)} 100%)`
                    : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", completed ? 0.62 : 0.46)} 0%, ${withThemeOpacity("surface", completed ? 0.24 : 0.16)} 100%)`,
                  border: `1px solid ${
                    active
                      ? mixWithTransparent(node.color, 0.46)
                      : withThemeOpacity("text", 0.08)
                  }`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <h3
                    style={{
                      color: themeColors.text,
                      ...typography.bodyStrong,
                      margin: 0,
                    }}
                    >
                      <LocalizedText text={node.title} />
                    </h3>
                </div>
              </div>
            </div>

            {node.id === "pipeline" && (
              <div
                style={{
                  margin: singleColumnSupport ? "12px 0 0 28px" : "14px 0 0 42px",
                  display: "grid",
                  gridTemplateColumns: singleColumnSupport
                    ? "1fr"
                    : "repeat(2, minmax(0, 1fr))",
                  gap: 10,
                }}
              >
                {supportNodes.map((support) => {
                  const active =
                    activePhase === support.activatesAt ||
                    phaseIndex(activePhase) > phaseIndex(support.activatesAt);
                  const SupportIcon = support.Icon;

                  return (
                    <div
                      key={support.id}
                      style={{
                        borderRadius: "var(--radius-lg)",
                        padding: "12px 12px 11px",
                        background: active
                          ? `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.74)} 0%, ${withThemeOpacity("surface", 0.5)} 100%)`
                          : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.42)} 0%, ${withThemeOpacity("surface", 0.2)} 100%)`,
                        border: `1px solid ${
                          active
                            ? mixWithTransparent(support.color, 0.34)
                            : withThemeOpacity("text", 0.08)
                        }`,
                        display: "flex",
                        gap: 10,
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: "var(--radius-md)",
                          background: mixWithTransparent(support.color, 0.1),
                          border: `1px solid ${mixWithTransparent(support.color, 0.18)}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: support.color,
                          flexShrink: 0,
                        }}
                      >
                        <FlowNodeGraphic
                          title={support.title}
                          Icon={SupportIcon}
                          imageSrc={support.imageSrc}
                          imageAlt={support.imageAlt}
                          imageWidth={support.imageWidth}
                          imageHeight={support.imageHeight}
                          iconSize={16}
                        />
                      </div>
                      <div>
                        <p
                          style={{
                            color: themeColors.text,
                            ...typography.caption,
                            fontWeight: fontWeights.bold,
                            margin: 0,
                          }}
                          >
                            <LocalizedText text={support.title} />
                          </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      <div
        style={{
          borderRadius: "var(--radius-xl)",
          padding: "14px 14px 13px",
          background: deliveryActive
            ? `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.9)} 0%, ${withThemeOpacity("surface", 0.78)} 100%)`
            : `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", deliveryComplete ? 0.58 : 0.44)} 0%, ${withThemeOpacity("surface", deliveryComplete ? 0.22 : 0.16)} 100%)`,
          border: `1px solid ${
            deliveryActive
              ? mixWithTransparent("#2dd4bf", 0.42)
              : deliveryComplete
              ? mixWithTransparent("#2dd4bf", 0.24)
              : withThemeOpacity("text", 0.08)
          }`,
          display: "flex",
          alignItems: "center",
          gap: 12,
          opacity: inView ? 1 : 0,
          transform: inView ? "translateY(0)" : "translateY(16px)",
          transition: "opacity 0.55s ease 0.24s, transform 0.55s ease 0.24s",
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "var(--radius-md)",
            background: mixWithTransparent("#2dd4bf", 0.1),
            border: `1px solid ${mixWithTransparent("#2dd4bf", 0.22)}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#2dd4bf",
            flexShrink: 0,
          }}
        >
          <CheckCircle2 size={18} />
        </div>
        <h3
          style={{
            color: themeColors.text,
            ...typography.bodyStrong,
            margin: 0,
            lineHeight: 1.1,
          }}
        >
          <span style={{ display: "block" }}>
            <LocalizedText text={copy.deliveryLines[0]} />
          </span>
          <span style={{ display: "block" }}>
            <LocalizedText text={copy.deliveryLines[1]} />
          </span>
        </h3>
      </div>

      <div
        style={{
          borderRadius: "var(--radius-xl)",
          padding: "16px 14px",
          background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.52)} 0%, ${withThemeOpacity("surface", 0.2)} 100%)`,
          border: `1px dashed ${
            rollbackActive
              ? withBrandOpacity("secondary", 0.42)
              : withThemeOpacity("text", 0.1)
          }`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 10,
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: "var(--radius-md)",
              background: mixWithTransparent(brandColors.secondary, 0.1),
              border: `1px solid ${withBrandOpacity("secondary", 0.24)}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: brandColors.secondary,
              flexShrink: 0,
            }}
          >
            <RefreshCcw size={18} />
          </div>
          <div>
            <h3
              style={{
                color: themeColors.text,
                ...typography.bodyStrong,
                margin: 0,
              }}
            >
              <LocalizedText text={copy.rollbackTitleMobile} />
            </h3>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, 0.2);
  const [frame, setFrame] = useState(0);
  const { messages } = useHomeI18n();
  const viewportWidth = useViewportWidth();
  const compactLayout = viewportWidth < 1040;
  const isMobile = viewportWidth < 640;
  const copy = messages.howItWorks;
  const mainNodes = useMemo(() => getMainNodes(copy.nodes), [copy.nodes]);
  const supportNodes = useMemo(
    () => getSupportNodes(copy.supportNodes),
    [copy.supportNodes],
  );

  useEffect(() => {
    if (!inView) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setFrame((currentFrame) => (currentFrame + 1) % phaseOrder.length);
    }, 3200);

    return () => window.clearInterval(intervalId);
  }, [inView]);

  const activePhase = phaseOrder[frame];

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      style={{
        padding: isMobile ? "72px 20px" : compactLayout ? "76px 32px" : "80px 80px",
        textAlign: "center",
        scrollMarginTop: 96,
      }}
    >
      <p
        style={{
          color: brandColors.primary,
          ...typography.eyebrow,
          marginBottom: 8,
          opacity: inView ? 1 : 0,
          transition: "opacity 0.6s",
        }}
      >
        <LocalizedText text={copy.eyebrow} />
      </p>
      <h2
        style={{
          color: themeColors.text,
          ...typography.title,
          margin: "0 0 14px",
          opacity: inView ? 1 : 0,
          transform: inView ? "translateY(0)" : "translateY(20px)",
          transition: "opacity 0.6s 0.1s, transform 0.6s 0.1s",
        }}
      >
        <LocalizedText text={copy.title} />
      </h2>
      <div
        style={{
          position: "relative",
          background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.96)} 0%, ${withThemeOpacity("surface", 0.92)} 100%)`,
          border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
          borderRadius: "var(--radius-xl)",
          padding: compactLayout ? "22px 14px 18px" : "24px 24px 20px",
          overflow: "hidden",
          opacity: inView ? 1 : 0,
          transform: inView ? "scale(1)" : "scale(0.98)",
          transition: "opacity 0.7s 0.2s, transform 0.7s 0.2s",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage:
              "radial-gradient(rgb(255 255 255 / 0.1) 1px, transparent 1px)",
            backgroundSize: compactLayout ? "16px 16px" : "18px 18px",
            opacity: 0.18,
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "linear-gradient(180deg, rgb(255 255 255 / 0.035) 0%, transparent 24%, transparent 100%)",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: isMobile ? -54 : -86,
            left: isMobile ? -36 : -28,
            width: isMobile ? 180 : 260,
            height: isMobile ? 180 : 260,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.08)} 0%, transparent 72%)`,
            filter: "blur(14px)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            right: isMobile ? -48 : -72,
            bottom: isMobile ? -62 : -92,
            width: isMobile ? 220 : 320,
            height: isMobile ? 220 : 320,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.08)} 0%, transparent 72%)`,
            filter: "blur(16px)",
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            position: "relative",
            zIndex: 1,
            display: "flex",
            justifyContent: "space-between",
            alignItems: compactLayout ? "flex-start" : "center",
            flexDirection: compactLayout ? "column" : "row",
            gap: compactLayout ? 10 : 12,
            marginBottom: compactLayout ? 16 : 18,
          }}
        >
          <div style={{ textAlign: "left" }}>
            <p
              style={{
                color: brandColors.primary,
                ...typography.caption,
                fontWeight: fontWeights.semibold,
                margin: "0 0 4px",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              <LocalizedText text={copy.boardEyebrow} />
            </p>
            <h3
              style={{
                color: themeColors.text,
                ...typography.cardTitle,
                margin: 0,
              }}
            >
              <LocalizedText text={copy.boardTitle} />
            </h3>
          </div>

          <div
            style={{
              padding: "8px 12px",
              borderRadius: "var(--radius-pill)",
              background:
                activePhase === "rollback"
                  ? `linear-gradient(135deg, ${withBrandOpacity("secondary", 0.18)} 0%, ${withThemeOpacity("surfaceStrong", 0.46)} 100%)`
                  : `linear-gradient(135deg, ${withBrandOpacity("primary", 0.18)} 0%, ${withThemeOpacity("surfaceStrong", 0.46)} 100%)`,
              border: `1px solid ${
                activePhase === "rollback"
                  ? withBrandOpacity("secondary", 0.36)
                  : withBrandOpacity("primary", 0.28)
              }`,
              color:
                activePhase === "rollback"
                  ? brandColors.secondary
                  : brandColors.primary,
              ...typography.caption,
              fontWeight: fontWeights.semibold,
            }}
          >
            {activePhase === "rollback"
              ? <LocalizedText text={copy.rollbackPreview} />
              : (
                <>
                  <LocalizedText text={copy.activePrefix} />:{" "}
                  <LocalizedText
                    text={
                      mainNodes.find((node) => node.id === activePhase)?.title ??
                      copy.flowFallback
                    }
                  />
                </>
              )}
          </div>
        </div>

        <div style={{ position: "relative", zIndex: 1 }}>
          {compactLayout ? (
            <MobileFlowDiagram
              activePhase={activePhase}
              inView={inView}
              singleColumnSupport={viewportWidth < 560}
              copy={copy}
              mainNodes={mainNodes}
              supportNodes={supportNodes}
            />
          ) : (
            <DesktopFlowDiagram
              activePhase={activePhase}
              inView={inView}
              copy={copy}
              mainNodes={mainNodes}
              supportNodes={supportNodes}
            />
          )}
        </div>
      </div>
    </section>
  );
}
