import { Blocks, Database, Workflow } from "lucide-react";
import { ArchitectureId } from "./projects/project-architecture";
import { resolveDatabaseEngineLogoSrc } from "@/lib/database-deployment-ui";
import { SupportItem } from "@/components/projects/ArchitectureSupportMatrix";

type SupportGroup = {
  description: string;
  items: SupportItem[];
  title: string;
};

type SupportContent = {
  description: string;
  groups: SupportGroup[];
  icon: typeof Blocks;
  kicker: string;
  title: string;
};

export const supportMatrix: Record<ArchitectureId, SupportContent> = {
  monolith: {
    kicker: "Application support",
    title: "Supported monolithic stacks",
    description: "",
    icon: Blocks,
    groups: [
      {
        title: "Web and API runtimes",
        description: "Choose the stack that best matches the application you want to ship.",
        items: [

          { name: "Next.js", subtitle: "React framework", logoSrc: "/deploy_icon/Next-js.svg" },
          { name: "React.js", subtitle: "Javascript library", logoSrc: "/deploy_icon/React_light_dark/React_dark.svg" },
          { name: "FastAPI", subtitle: "Python API", logoSrc: "/deploy_icon/fastapi.svg" },
          { name: "Flask", subtitle: "Python web", logoSrc: "/deploy_icon/flask_api.png" },
          { name: "PHP", subtitle: "Server-side runtime", logoSrc: "/Php-logo.svg" },
          { name: "Laravel", subtitle: "PHP framework", logoSrc: "/deploy_icon/laravel.svg" },
          { name: "Spring Boot", subtitle: "Gradle", logoSrc: "/deploy_icon/spring.svg" },
          { name: "Spring Boot", subtitle: "Maven", logoSrc: "/deploy_icon/spring.svg" },
          { name: "Node.js", subtitle: "JavaScript runtime", logoSrc: "/deploy_icon/Node.js.svg" },
          { name: "Python", subtitle: "General runtime", logoSrc: "/Python-logo.svg" },
        ],
      },
    ],
  },
  microservice: {
    kicker: "Service support",
    title: "Supported microservice stacks",
    description: "",
    icon: Workflow,
    groups: [
      {
        title: "Backend services",
        description: "Each detected service can be provisioned independently with these supported builds.",
        items: [
          { name: "Spring Boot", subtitle: "Gradle", logoSrc: "/deploy_icon/spring.svg" },
          { name: "Spring Boot", subtitle: "Maven", logoSrc: "/deploy_icon/spring.svg" },
        ],
      },
    ],
  },
  database: {
    kicker: "Data layer support",
    title: "Supported database engines",
    description: "",
    icon: Database,
    groups: [
      {
        title: "Single database",
        description: "Supported for one-off managed database deployments.",
        items: [
          { name: "PostgreSQL", logoSrc: resolveDatabaseEngineLogoSrc("postgresql") },
          { name: "MySQL", logoSrc: resolveDatabaseEngineLogoSrc("mysql") },
          { name: "SQL Server", logoSrc: resolveDatabaseEngineLogoSrc("sqlserver") },
          { name: "Cassandra", logoSrc: resolveDatabaseEngineLogoSrc("cassandra") },
          { name: "Oracle", logoSrc: resolveDatabaseEngineLogoSrc("oracle") },
          { name: "MongoDB",logoSrc: resolveDatabaseEngineLogoSrc("mongodb") },
          { name: "Redis", logoSrc: resolveDatabaseEngineLogoSrc("redis") },
        ],
      },
      {
        title: "Database cluster",
        description: "Supported for clustered or replicated data-tier setups.",
        items: [
          { name: "PostgreSQL", logoSrc: resolveDatabaseEngineLogoSrc("postgresql") },
          { name: "MySQL", logoSrc: resolveDatabaseEngineLogoSrc("mysql") },
          { name: "Cassandra", logoSrc: resolveDatabaseEngineLogoSrc("cassandra") },
          { name: "MongoDB", logoSrc: resolveDatabaseEngineLogoSrc("mongodb") },
        ],
      },
    ],
  },
};