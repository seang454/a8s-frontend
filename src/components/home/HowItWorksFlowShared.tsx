import Image from "next/image";
import { getPublicAssetUrl } from "@/lib/assets";
import { withThemeOpacity } from "@/styles/colors";
import type { FlowConnectorProps, FlowNodeGraphicProps } from "@/types/howItWorks";

export function FlowNodeGraphic({
  title,
  Icon,
  imageSrc,
  imageAlt,
  imageWidth,
  imageHeight,
  iconSize,
}: FlowNodeGraphicProps) {
  if (imageSrc) {
    return (
      <Image
        src={getPublicAssetUrl(imageSrc)}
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

export function FlowConnector({
  d,
  active,
  accent,
  dashed = false,
}: FlowConnectorProps) {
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
