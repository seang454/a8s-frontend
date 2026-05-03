import { Blocks, Database, Workflow, Layers3, type LucideIcon } from "lucide-react";

export type ArchitectureId = "monolith" | "microservice" | "database";

export type ArchitectureOption = {
  id: ArchitectureId;
  label: string;
  icon: LucideIcon;
  kicker: string;
  description: string;
  highlights: string[];
  tone: string;
};

export const architectureOptions: ArchitectureOption[] = [
  {
    id: "monolith",
    label: "Monolithic",
    icon: Blocks,
    kicker: "Unified architecture",
    description: "A fast path for a single app, one repo, and one production target.",
    highlights: ["One deployable service", "Simple release flow", "Great for MVPs"],
    tone: "#ff8a45",
  },
  {
    id: "microservice",
    label: "Microservice",
    icon: Workflow,
    kicker: "Recommended pattern",
    description: "Split services cleanly while keeping shared delivery standards from day one.",
    highlights: ["Scalable team ownership", "Multiple services", "Independent releases"],
    tone: "#ff6a18",
  },
  {
    id: "database",
    label: "Database",
    icon: Database,
    kicker: "Managed data layer",
    description: "Provision a production database stack first, then wire services into it later.",
    highlights: ["Managed storage", "Useful for data-first work", "Easy secret mapping"],
    tone: "#ff7340",
  },
];
