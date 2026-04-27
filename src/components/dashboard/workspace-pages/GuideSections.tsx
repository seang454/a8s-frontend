"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Boxes,
  FolderKanban,
  LayoutDashboard,
  Shield,
  TerminalSquare,
  type LucideIcon,
} from "lucide-react";
import { borderRadius } from "@/styles/border";
import {
  WorkspaceSurface,
} from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

type GuideQuickLink = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

type GuideSupportItem = {
  label: string;
  text: string;
  icon: LucideIcon;
};

const quickLinks: GuideQuickLink[] = [
  {
    title: "Start a new project",
    description:
      "Choose an architecture and begin a monolith, database, or microservice flow.",
    href: "/project/new",
    icon: LayoutDashboard,
  },
  {
    title: "Review deployments",
    description:
      "Inspect recent build history, deployment states, and release details.",
    href: "/deployments",
    icon: FolderKanban,
  },
  {
    title: "Scan an image",
    description:
      "Open the security scanner and review vulnerabilities before deployment.",
    href: "/image-scanner",
    icon: Shield,
  },
  {
    title: "Browse projects",
    description:
      "Jump back to your live project list and open detail pages quickly.",
    href: "/dashboard",
    icon: Boxes,
  },
];

const guideSteps = [
  "Create or import a project from the New Project flow.",
  "Deploy a first version and watch its deployment logs.",
  "Open project details to confirm routes, statuses, and access info.",
  "Run an image scan before pushing sensitive changes to production.",
  "Use monitoring to keep an eye on rollout health and failures.",
];

const supportCards: GuideSupportItem[] = [
  {
    label: "Project detail and console",
    text: "Use the project overview and DB console for day-to-day inspection.",
    icon: TerminalSquare,
  },
  {
    label: "Security and observability",
    text: "Pair image scanning with logs and monitoring before production deploys.",
    icon: Shield,
  },
];

function GuideQuickLinkCard({ item }: { item: GuideQuickLink }) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className="grid gap-4 no-underline"
      style={{
        color: "var(--dashboard-text)",
      }}
    >
      <WorkspaceSurface padding="18px" className="grid gap-4 h-full">
        <span
          className="inline-flex items-center justify-center"
          style={{
            width: 40,
            height: 40,
            borderRadius: borderRadius.lg,
            background: "var(--dashboard-accent-soft)",
            color: "var(--dashboard-accent)",
          }}
        >
          <Icon size={18} />
        </span>
        <div className="grid gap-2">
          <span
            className="type-body-strong"
            style={{ fontSize: 18 }}
          >
            {item.title}
          </span>
          <span
            className="type-body-sm"
            style={{ color: "var(--dashboard-muted-strong)" }}
          >
            {item.description}
          </span>
        </div>
        <span
          className="inline-flex items-center gap-2"
          style={{ color: "var(--dashboard-accent)", fontSize: 13 }}
        >
          Open
          <ArrowRight size={14} />
        </span>
      </WorkspaceSurface>
    </Link>
  );
}

function GuideStepList() {
  return (
    <div className="grid gap-3">
      {guideSteps.map((step, index) => (
        <div
          key={step}
          className="flex items-start gap-3"
          style={{
            padding: "12px 14px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
          }}
        >
          <span
            className="inline-flex items-center justify-center"
            style={{
              width: 24,
              height: 24,
              borderRadius: borderRadius.circle,
              background: "var(--dashboard-accent-soft)",
              color: "var(--dashboard-accent)",
              fontSize: 12,
              flexShrink: 0,
            }}
          >
            {index + 1}
          </span>
          <span
            className="type-body-sm"
            style={{ color: "var(--dashboard-muted-strong)" }}
          >
            {step}
          </span>
        </div>
      ))}
    </div>
  );
}

function GuideSupportCards() {
  return (
    <div
      className="grid gap-3"
      style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
      }}
    >
      {supportCards.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="grid gap-2"
            style={{
              padding: "14px 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel-soft)",
            }}
          >
            <span
              className="inline-flex items-center justify-center"
              style={{
                width: 34,
                height: 34,
                borderRadius: borderRadius.lg,
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-accent)",
              }}
            >
              <Icon size={16} />
            </span>
            <span
              className="type-body-strong"
              style={{ color: "var(--dashboard-text)" }}
            >
              {item.label}
            </span>
            <span
              className="type-body-sm"
              style={{ color: "var(--dashboard-muted-strong)" }}
            >
              {item.text}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function GuideQuickLinksGrid() {
  return (
    <div
      className="grid gap-5"
      style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
      }}
    >
      {quickLinks.map((item) => (
        <GuideQuickLinkCard key={item.title} item={item} />
      ))}
    </div>
  );
}

export function GuideSuggestedFlowCard() {
  return (
    <WorkspaceSurface padding="18px" className="grid gap-5">
      <div className="flex items-center gap-3">
        <span
          className="inline-flex items-center justify-center"
          style={{
            width: 40,
            height: 40,
            borderRadius: borderRadius.lg,
            background: "var(--dashboard-panel)",
            color: "var(--dashboard-accent)",
          }}
        >
          <BookOpen size={18} />
        </span>
        <div className="grid gap-1">
          <span
            className="type-body-strong"
            style={{ color: "var(--dashboard-text)", fontSize: 18 }}
          >
            Suggested flow
          </span>
          <span
            className="type-body-sm"
            style={{ color: "var(--dashboard-muted)" }}
          >
            A simple order that fits most teams getting started.
          </span>
        </div>
      </div>

      <GuideStepList />
      <GuideSupportCards />
    </WorkspaceSurface>
  );
}
