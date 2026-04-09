type HomeParticle = {
  id: number;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
};

type HomeFeatureCardLayoutItem = {
  gridColumn: string;
  gridRow: string;
  minHeight: number;
};

type PoweredCircuitAccent = "primary" | "secondary" | "neutral";

type PoweredCircuitPath = {
  d: string;
  baseStroke: string;
  baseWidth: number;
  activeWidth: number;
  delay: string;
  activeStroke?: string;
  accent?: PoweredCircuitAccent;
};

type PoweredCircuitNode = {
  x: number;
  y: number;
  fill: string;
  delay: string;
};

type PoweredCircuitNodePosition = readonly [number, number];

type ServiceVisualVariant = "stack" | "flow" | "observability" | "shield";

type HomeServiceCardKey =
  | "platformSetup"
  | "pipelineAutomation"
  | "observability"
  | "recoverySupport";

type HomeServiceCardMeta = {
  key: HomeServiceCardKey;
  accent: string;
  variant: ServiceVisualVariant;
};

export type {
  HomeFeatureCardLayoutItem,
  HomeParticle,
  HomeServiceCardKey,
  HomeServiceCardMeta,
  PoweredCircuitAccent,
  PoweredCircuitNode,
  PoweredCircuitNodePosition,
  PoweredCircuitPath,
  ServiceVisualVariant,
};
