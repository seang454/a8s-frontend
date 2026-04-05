import { CheckCircle2, RefreshCcw } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { FlowConnector, FlowNodeGraphic } from "./HowItWorksFlowShared";
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  DELIVERY_NODE_HEIGHT,
  DELIVERY_NODE_WIDTH,
  ROLLBACK_NODE_HEIGHT,
  ROLLBACK_NODE_WIDTH,
  isPathActive,
  isPhaseActive,
  isPhaseDone,
  phaseIndex,
  toPercent,
} from "@/data/home/howItWorksData";
import {
  brandColors,
  mixWithTransparent,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import type { DesktopFlowDiagramProps } from "@/types/howItWorks";

export function HowItWorksDesktopDiagram({
  activePhase,
  inView,
  copy,
  mainNodes,
  supportNodes,
}: DesktopFlowDiagramProps) {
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
          d={`M ${triggerExitX} ${triggerCenterY} C ${triggerExitX + 18} ${triggerCenterY}, ${pipelineEntryX - 18} ${pipelineCenterY}, ${pipelineEntryX} ${pipelineCenterY}`}
          active={isPathActive(activePhase, "trigger")}
          accent={withBrandOpacity("primary", 0.82)}
        />
        <FlowConnector
          d={`M ${pipelineExitX} ${pipelineCenterY} C ${pipelineExitX + 18} ${pipelineCenterY}, ${gitopsEntryX - 18} ${gitopsCenterY}, ${gitopsEntryX} ${gitopsCenterY}`}
          active={isPathActive(activePhase, "pipeline")}
          accent={withBrandOpacity("primary", 0.82)}
        />
        <FlowConnector
          d={`M ${gitopsExitX} ${gitopsCenterY} C ${gitopsExitX + 18} ${gitopsCenterY}, ${argocdEntryX - 18} ${argocdCenterY}, ${argocdEntryX} ${argocdCenterY}`}
          active={isPathActive(activePhase, "gitops")}
          accent={withBrandOpacity("primary", 0.82)}
        />
        <FlowConnector
          d={`M ${argocdExitX} ${argocdCenterY} C ${argocdExitX + 16} ${argocdCenterY}, ${domainEntryX - 16} ${domainCenterY}, ${domainEntryX} ${domainCenterY}`}
          active={isPathActive(activePhase, "argocd")}
          accent={withBrandOpacity("primary", 0.82)}
        />
        <FlowConnector
          d={`M ${domainCenterX} ${domainBottomY} C ${domainCenterX} ${domainBottomY + 58}, ${deliveryCenterX} ${deliveryNode.y - 36}, ${deliveryCenterX} ${deliveryNode.y}`}
          active={isPathActive(activePhase, "domain")}
          accent={mixWithTransparent("#2dd4bf", 0.9)}
          dashed
        />

        <FlowConnector
          d={`M ${pipelineNode.x + 26} ${pipelineBottomY} C ${pipelineNode.x + 20} ${pipelineBottomY + 34}, ${detectNode.x} ${detectTopY - 24}, ${detectNode.x} ${detectTopY}`}
          active={isPathActive(activePhase, "pipeline")}
          accent={mixWithTransparent("#34d399", 0.92)}
          dashed
        />
        <FlowConnector
          d={`M ${pipelineNode.x + pipelineNode.width / 2} ${pipelineBottomY} C ${pipelineNode.x + pipelineNode.width / 2} ${pipelineBottomY + 36}, ${dockerfileNode.x} ${dockerfileTopY - 22}, ${dockerfileNode.x} ${dockerfileTopY}`}
          active={isPathActive(activePhase, "pipeline")}
          accent={mixWithTransparent("#f59e0b", 0.92)}
          dashed
        />
        <FlowConnector
          d={`M ${pipelineNode.x + pipelineNode.width - 26} ${pipelineBottomY} C ${pipelineNode.x + pipelineNode.width - 20} ${pipelineBottomY + 34}, ${scanNode.x} ${scanTopY - 24}, ${scanNode.x} ${scanTopY}`}
          active={isPathActive(activePhase, "pipeline")}
          accent={withBrandOpacity("primary", 0.82)}
          dashed
        />
        <FlowConnector
          d={`M ${gitopsNode.x + gitopsNode.width / 2} ${gitopsBottomY} C ${gitopsNode.x + gitopsNode.width / 2} ${gitopsBottomY + 38}, ${versionsNode.x} ${versionsTopY - 22}, ${versionsNode.x} ${versionsTopY}`}
          active={isPathActive(activePhase, "gitops")}
          accent={mixWithTransparent("#c084fc", 0.9)}
          dashed
        />

        <FlowConnector
          d={`M ${versionsNode.x + versionsNode.size / 2} ${versionsNode.y} C ${versionsNode.x + 86} ${versionsNode.y}, ${rollbackNode.x - 24} ${rollbackNode.y - 18}, ${rollbackNode.x} ${rollbackNode.y + rollbackNode.height / 2}`}
          active={isPathActive(activePhase, "rollback")}
          accent={withBrandOpacity("secondary", 0.76)}
          dashed
        />
        <FlowConnector
          d={`M ${rollbackCenterX} ${rollbackNode.y} C ${rollbackCenterX} ${rollbackNode.y - 58}, ${argocdCenterX} ${rollbackNode.y - 108}, ${argocdCenterX} ${argocdBottomY}`}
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
                  background: `radial-gradient(circle at 50% 0%, ${mixWithTransparent(node.color, 0.16)} 0%, transparent 68%)`,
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
              width: 112,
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
