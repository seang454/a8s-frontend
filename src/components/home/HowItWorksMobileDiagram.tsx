import { CheckCircle2, RefreshCcw } from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { FlowNodeGraphic } from "./HowItWorksFlowShared";
import {
  isPhaseActive,
  isPhaseDone,
  phaseIndex,
} from "@/data/home/howItWorksData";
import { brandColors, mixWithTransparent, withBrandOpacity, withThemeOpacity } from "@/styles/colors";
import type { MobileFlowDiagramProps } from "@/types/howItWorks";

export function HowItWorksMobileDiagram({
  activePhase,
  inView,
  singleColumnSupport,
  copy,
  mainNodes,
  supportNodes,
}: MobileFlowDiagramProps) {
  const rollbackActive = activePhase === "rollback";
  const deliveryActive = activePhase === "domain";
  const deliveryComplete = phaseIndex(activePhase) > phaseIndex("domain");

  return (
    <div className="grid gap-3.5">
      {mainNodes.map((node, index) => {
        const active = isPhaseActive(activePhase, node.id);
        const completed = isPhaseDone(activePhase, node.id);
        const Icon = node.Icon;

        return (
          <div className="relative pl-7" key={node.id}>
            {index < mainNodes.length - 1 && (
              <div className="absolute left-[12px] top-[48px] w-0.5"
                aria-hidden="true"
                style={{
                  bottom: -16,
                  borderRadius: "var(--radius-pill)",
                  background: completed
                    ? `linear-gradient(180deg, ${withBrandOpacity("primary", 0.56)} 0%, ${withBrandOpacity("secondary", 0.4)} 100%)`
                    : withThemeOpacity("text", 0.14),
                }}
              />
            )}

            <div className="grid gap-3.5 items-start"
              style={{
                gridTemplateColumns: "56px minmax(0, 1fr)",
                opacity: inView ? 1 : 0,
                transform: inView ? "translateY(0)" : "translateY(16px)",
                transition: `opacity 0.55s ease ${index * 0.05}s, transform 0.55s ease ${index * 0.05}s`,
              }}
            >
              <div className="w-14 h-14 flex items-center justify-center"
                style={{
                  borderRadius: "var(--radius-lg)",
                  background: mixWithTransparent(node.color, active ? 0.16 : 0.08),
                  border: `1px solid ${
                    active
                      ? mixWithTransparent(node.color, 0.42)
                      : withThemeOpacity("text", 0.08)
                  }`,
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
                <div className="flex items-center gap-3"
                >
                  <h3 className="text-content type-body-strong m-0"
                  >
                    <LocalizedText text={node.title} />
                  </h3>
                </div>
              </div>
            </div>

            {node.id === "pipeline" && (
              <div className="grid gap-2.5"
                style={{
                  margin: singleColumnSupport ? "12px 0 0 28px" : "14px 0 0 42px",
                  gridTemplateColumns: singleColumnSupport
                    ? "1fr"
                    : "repeat(2, minmax(0, 1fr))",
                }}
              >
                {supportNodes.map((support) => {
                  const active =
                    activePhase === support.activatesAt ||
                    phaseIndex(activePhase) > phaseIndex(support.activatesAt);
                  const SupportIcon = support.Icon;

                  return (
                    <div className="flex gap-2.5 items-center"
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
                      }}
                    >
                      <div className="w-9 h-9 flex items-center justify-center"
                        style={{
                          borderRadius: "var(--radius-md)",
                          background: mixWithTransparent(support.color, 0.1),
                          border: `1px solid ${mixWithTransparent(support.color, 0.18)}`,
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
                        <p className="text-content type-caption weight-bold m-0"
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

      <div className="flex items-center gap-3"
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
          opacity: inView ? 1 : 0,
          transform: inView ? "translateY(0)" : "translateY(16px)",
          transition: "opacity 0.55s ease 0.24s, transform 0.55s ease 0.24s",
        }}
      >
        <div className="w-10 h-10 flex items-center justify-center"
          style={{
            borderRadius: "var(--radius-md)",
            background: mixWithTransparent("#2dd4bf", 0.1),
            border: `1px solid ${mixWithTransparent("#2dd4bf", 0.22)}`,
            color: "#2dd4bf",
            flexShrink: 0,
          }}
        >
          <CheckCircle2 size={18} />
        </div>
        <h3 className="text-content type-body-strong m-0"
          style={{
            lineHeight: 1.1,
          }}
        >
          <span className="block">
            <LocalizedText text={copy.deliveryLines[0]} />
          </span>
          <span className="block">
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
        <div className="flex items-center gap-3 mb-2.5"
        >
          <div className="w-10 h-10 flex items-center justify-center text-secondary"
            style={{
              borderRadius: "var(--radius-md)",
              background: mixWithTransparent(brandColors.secondary, 0.1),
              border: `1px solid ${withBrandOpacity("secondary", 0.24)}`,
              flexShrink: 0,
            }}
          >
            <RefreshCcw size={18} />
          </div>
          <div>
            <h3 className="text-content type-body-strong m-0"
            >
              <LocalizedText text={copy.rollbackTitleMobile} />
            </h3>
          </div>
        </div>
      </div>
    </div>
  );
}
