import { brandColors } from "@/styles/colors";
import type {
  HomeFeatureCardLayoutItem,
  HomeParticle,
  HomeServiceCardMeta,
  PoweredCircuitNodePosition,
  PoweredCircuitPath,
} from "@/types/homeVisual";

const homeParticles: readonly HomeParticle[] = [
  { id: 0, x: 7, y: 14, size: 2.4, duration: 18, delay: 0.4, opacity: 0.18 },
  { id: 1, x: 15, y: 62, size: 3.1, duration: 12, delay: 1.1, opacity: 0.2 },
  { id: 2, x: 23, y: 28, size: 1.8, duration: 15, delay: 2.4, opacity: 0.12 },
  { id: 3, x: 31, y: 78, size: 2.7, duration: 10, delay: 0.8, opacity: 0.24 },
  { id: 4, x: 38, y: 46, size: 1.4, duration: 17, delay: 3.2, opacity: 0.14 },
  { id: 5, x: 44, y: 18, size: 2.2, duration: 13, delay: 1.9, opacity: 0.2 },
  { id: 6, x: 52, y: 68, size: 3.4, duration: 16, delay: 0.2, opacity: 0.16 },
  { id: 7, x: 59, y: 34, size: 1.9, duration: 11, delay: 2.8, opacity: 0.28 },
  { id: 8, x: 64, y: 82, size: 2.6, duration: 14, delay: 4.3, opacity: 0.11 },
  { id: 9, x: 70, y: 12, size: 1.5, duration: 19, delay: 1.4, opacity: 0.17 },
  { id: 10, x: 76, y: 54, size: 2.9, duration: 9, delay: 0.9, opacity: 0.22 },
  { id: 11, x: 81, y: 24, size: 1.7, duration: 16, delay: 3.6, opacity: 0.1 },
  { id: 12, x: 86, y: 71, size: 3.2, duration: 12, delay: 2.1, opacity: 0.2 },
  { id: 13, x: 91, y: 39, size: 2.1, duration: 18, delay: 5.1, opacity: 0.13 },
  { id: 14, x: 11, y: 88, size: 1.3, duration: 20, delay: 1.7, opacity: 0.09 },
  { id: 15, x: 27, y: 8, size: 2.5, duration: 14, delay: 4.9, opacity: 0.19 },
  { id: 16, x: 57, y: 92, size: 1.6, duration: 17, delay: 2.7, opacity: 0.15 },
  { id: 17, x: 94, y: 60, size: 2.8, duration: 11, delay: 0.6, opacity: 0.23 },
];

const featureCardLayout: readonly HomeFeatureCardLayoutItem[] = [
  { gridColumn: "1 / span 6", gridRow: "1", minHeight: 170 },
  { gridColumn: "7 / span 6", gridRow: "1", minHeight: 170 },
  { gridColumn: "1 / span 3", gridRow: "2", minHeight: 146 },
  { gridColumn: "4 / span 3", gridRow: "2", minHeight: 146 },
  { gridColumn: "7 / span 6", gridRow: "2", minHeight: 146 },
  { gridColumn: "1 / span 6", gridRow: "3", minHeight: 146 },
  { gridColumn: "7 / span 6", gridRow: "3", minHeight: 146 },
];

const poweredBoardCircuitPaths: readonly PoweredCircuitPath[] = [
  { d: "M600 84 V126 H165 V196", accent: "primary", baseStroke: "rgba(255,255,255,0.08)", baseWidth: 2, activeWidth: 2.1, delay: "0s, 0s" },
  { d: "M600 84 V126 H600 V196", accent: "neutral", baseStroke: "rgba(255,255,255,0.09)", baseWidth: 2, activeWidth: 2, delay: "0.24s, 0.12s" },
  { d: "M600 84 V126 H1035 V196", accent: "secondary", baseStroke: "rgba(255,255,255,0.08)", baseWidth: 2, activeWidth: 2.2, delay: "0.4s, 0.2s" },
  { d: "M600 84 V306 H140 V390", accent: "primary", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "0.56s, 0.28s" },
  { d: "M600 84 V306 H430 V390", accent: "primary", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "0.76s, 0.38s" },
  { d: "M600 84 V306 H725 V390", accent: "secondary", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "0.98s, 0.49s" },
  { d: "M600 84 V306 H1055 V390", accent: "secondary", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "1.18s, 0.59s" },
];

const poweredBoardCircuitNodes: readonly PoweredCircuitNodePosition[] = [
  [600, 84],
  [165, 196],
  [600, 196],
  [1035, 196],
  [140, 390],
  [430, 390],
  [725, 390],
  [1055, 390],
];

const poweredBoardCompactTabletCircuitPaths: readonly PoweredCircuitPath[] = [
  { d: "M600 88 V204", accent: "primary", baseStroke: "rgba(255,255,255,0.08)", baseWidth: 2, activeWidth: 2.1, delay: "0s, 0s" },
  { d: "M600 204 H200 V330", accent: "primary", baseStroke: "rgba(255,255,255,0.07)", baseWidth: 2, activeWidth: 2, delay: "0.18s, 0.08s" },
  { d: "M600 204 H600 V330", accent: "neutral", baseStroke: "rgba(255,255,255,0.08)", baseWidth: 2, activeWidth: 2, delay: "0.3s, 0.14s" },
  { d: "M600 204 H1000 V330", accent: "secondary", baseStroke: "rgba(255,255,255,0.07)", baseWidth: 2, activeWidth: 2.1, delay: "0.42s, 0.2s" },
  { d: "M600 204 V534", accent: "neutral", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "0.56s, 0.28s" },
  { d: "M600 534 H200", accent: "primary", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "0.72s, 0.36s" },
  { d: "M600 534 H600", accent: "primary", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "0.86s, 0.42s" },
  { d: "M600 534 H1000", accent: "secondary", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "1s, 0.5s" },
  { d: "M600 534 V710", accent: "secondary", baseStroke: "rgba(255,255,255,0.05)", baseWidth: 2, activeWidth: 2, delay: "1.14s, 0.56s" },
];

const poweredBoardCompactTabletCircuitNodes: readonly PoweredCircuitNodePosition[] = [
  [600, 88],
  [600, 204],
  [200, 330],
  [600, 330],
  [1000, 330],
  [600, 534],
  [200, 534],
  [600, 534],
  [1000, 534],
  [600, 710],
];

const poweredBoardCompactMobileCircuitPaths: readonly PoweredCircuitPath[] = [
  { d: "M500 92 V216", accent: "primary", baseStroke: "rgba(255,255,255,0.08)", baseWidth: 2, activeWidth: 2.1, delay: "0s, 0s" },
  { d: "M500 216 H248 V352", accent: "primary", baseStroke: "rgba(255,255,255,0.07)", baseWidth: 2, activeWidth: 2, delay: "0.16s, 0.08s" },
  { d: "M500 216 H752 V352", accent: "secondary", baseStroke: "rgba(255,255,255,0.07)", baseWidth: 2, activeWidth: 2.1, delay: "0.3s, 0.14s" },
  { d: "M500 216 V560", accent: "neutral", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "0.46s, 0.22s" },
  { d: "M500 560 H248", accent: "primary", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "0.62s, 0.3s" },
  { d: "M500 560 H752", accent: "secondary", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "0.78s, 0.38s" },
  { d: "M500 560 V902", accent: "neutral", baseStroke: "rgba(255,255,255,0.05)", baseWidth: 2, activeWidth: 2, delay: "0.96s, 0.48s" },
  { d: "M500 902 H248", accent: "primary", baseStroke: "rgba(255,255,255,0.05)", baseWidth: 2, activeWidth: 2, delay: "1.12s, 0.56s" },
  { d: "M500 902 H752", accent: "secondary", baseStroke: "rgba(255,255,255,0.05)", baseWidth: 2, activeWidth: 2, delay: "1.26s, 0.62s" },
  { d: "M500 902 V1088", accent: "secondary", baseStroke: "rgba(255,255,255,0.05)", baseWidth: 2, activeWidth: 2, delay: "1.42s, 0.7s" },
];

const poweredBoardCompactMobileCircuitNodes: readonly PoweredCircuitNodePosition[] = [
  [500, 92],
  [500, 216],
  [248, 352],
  [752, 352],
  [500, 560],
  [248, 560],
  [752, 560],
  [500, 902],
  [248, 902],
  [752, 902],
  [500, 1088],
];

const poweredBoardCompactPhoneCircuitPaths: readonly PoweredCircuitPath[] = [
  { d: "M500 88 V180 H210 V1200", accent: "primary", baseStroke: "rgba(255,255,255,0.08)", baseWidth: 2, activeWidth: 2.1, delay: "0s, 0s" },
  { d: "M210 248 H128", accent: "primary", baseStroke: "rgba(255,255,255,0.07)", baseWidth: 2, activeWidth: 2, delay: "0.18s, 0.08s" },
  { d: "M210 396 H128", accent: "secondary", baseStroke: "rgba(255,255,255,0.07)", baseWidth: 2, activeWidth: 2, delay: "0.32s, 0.14s" },
  { d: "M210 544 H128", accent: "primary", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "0.48s, 0.22s" },
  { d: "M210 692 H128", accent: "secondary", baseStroke: "rgba(255,255,255,0.06)", baseWidth: 2, activeWidth: 2, delay: "0.64s, 0.3s" },
  { d: "M210 840 H128", accent: "primary", baseStroke: "rgba(255,255,255,0.05)", baseWidth: 2, activeWidth: 2, delay: "0.8s, 0.38s" },
  { d: "M210 988 H128", accent: "secondary", baseStroke: "rgba(255,255,255,0.05)", baseWidth: 2, activeWidth: 2, delay: "0.96s, 0.46s" },
  { d: "M210 1136 H128", accent: "primary", baseStroke: "rgba(255,255,255,0.05)", baseWidth: 2, activeWidth: 2, delay: "1.12s, 0.54s" },
];

const poweredBoardCompactPhoneCircuitNodes: readonly PoweredCircuitNodePosition[] = [
  [500, 88],
  [210, 180],
  [210, 248],
  [210, 396],
  [210, 544],
  [210, 692],
  [210, 840],
  [210, 988],
  [210, 1136],
];

const serviceCardMeta: readonly HomeServiceCardMeta[] = [
  { key: "platformSetup", accent: "#7c8cff", variant: "stack" },
  { key: "pipelineAutomation", accent: brandColors.primary, variant: "flow" },
  { key: "observability", accent: "#60a5fa", variant: "observability" },
  { key: "recoverySupport", accent: "#a78bfa", variant: "shield" },
];

export {
  featureCardLayout,
  homeParticles,
  poweredBoardCircuitNodes,
  poweredBoardCircuitPaths,
  poweredBoardCompactMobileCircuitNodes,
  poweredBoardCompactMobileCircuitPaths,
  poweredBoardCompactPhoneCircuitNodes,
  poweredBoardCompactPhoneCircuitPaths,
  poweredBoardCompactTabletCircuitNodes,
  poweredBoardCompactTabletCircuitPaths,
  serviceCardMeta,
};
