"use client";

import Image from "next/image";
import {
  Braces,
  Layers3,
  ServerCog,
} from "lucide-react";
import type { ArchitectureId } from "@/data/projects/project-architecture";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { supportMatrix } from "@/data/supportmatrix";

export type SupportItem = {
  accent?: string;
  logoSrc?: string | null;
  name: string;
  subtitle?: string;
};

function SupportBadge({
  item,
}: {
  item: SupportItem;
}) {
  const fallbackLetter = item.name.charAt(0).toUpperCase();

  return (
    <div
      className="grid gap-3"
      style={{
        padding: "14px 14px 13px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 90%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
      }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className="inline-flex items-center justify-center shrink-0"
          style={{
            width: 42,
            height: 42,
            borderRadius: borderRadius.lg,
            border: "1px solid color-mix(in srgb, var(--dashboard-border) 76%, transparent)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
            color: item.accent || "var(--dashboard-accent)",
            overflow: "hidden",
          }}
        >
          {item.logoSrc ? (
            <Image
              src={item.logoSrc}
              alt={`${item.name} logo`}
              width={22}
              height={22}
              style={{ width: 22, height: 22, objectFit: "contain" }}
            />
          ) : (
            <span
              style={{
                ...typography.bodyStrong,
                fontSize: 16,
                color: item.accent || "var(--dashboard-accent)",
              }}
            >
              {fallbackLetter}
            </span>
          )}
        </span>

        <div className="grid gap-0.5 min-w-0">
          <span
            className="type-body-strong"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 14,
              overflowWrap: "anywhere",
            }}
          >
            {item.name}
          </span>
          {item.subtitle ? (
            <span
              className="type-caption"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              {item.subtitle}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function ArchitectureSupportMatrix({
  architecture,
}: {
  architecture: ArchitectureId;
}) {
  const content = supportMatrix[architecture];
  const Icon = content.icon;

  return (
    <section
      className="grid gap-4"
      style={{
        padding: "24px 22px",
        borderRadius: borderRadius.xl,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 98%, white 2%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 97%, transparent) 100%)",
        boxShadow:
          "0 16px 36px color-mix(in srgb, var(--dashboard-shadow) 18%, transparent)",
      }}
    >
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className="inline-flex items-center justify-center shrink-0"
            style={{
              width: 48,
              height: 48,
              borderRadius: borderRadius.lg,
              border: "1px solid color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-border) 82%)",
              background:
                "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent-soft) 78%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
              color: "var(--dashboard-accent)",
            }}
          >
            <Icon size={20} />
          </span>

          <div className="grid gap-1.5 min-w-0">
            <span
              className="type-caption uppercase"
              style={{
                color: "var(--dashboard-muted)",
                letterSpacing: "0.08em",
              }}
            >
              {content.kicker}
            </span>

            <h2
              className="type-body-strong m-0"
              style={{
                color: "var(--dashboard-text)",
                fontSize: 24,
              }}
            >
              {content.title}
            </h2>

            <p
              className="type-body-sm m-0 max-w-180"
              style={{
                color: "var(--dashboard-muted-strong)",
              }}
            >
              {content.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {architecture === "microservice" ? (
            <span
              className="inline-flex min-h-8 items-center justify-center gap-2"
              style={{
                padding: "0 10px",
                borderRadius: borderRadius.pill,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-muted-strong)",
                ...typography.caption,
                lineHeight: 1,
              }}
            >
              <Layers3 size={13} />
              Service-by-service deploys
            </span>
          ) : null}

          {architecture === "database" ? (
            <span
              className="inline-flex min-h-8 items-center justify-center gap-2"
              style={{
                padding: "0 10px",
                borderRadius: borderRadius.pill,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-muted-strong)",
                ...typography.caption,
                lineHeight: 1,
              }}
            >
              <ServerCog size={13} />
              Single + Cluster
            </span>
          ) : null}

          {architecture === "monolith" ? (
            <span
              className="inline-flex min-h-8 items-center justify-center gap-2"
              style={{
                padding: "0 10px",
                borderRadius: borderRadius.pill,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-muted-strong)",
                ...typography.caption,
                lineHeight: 1,
              }}
            >
              <Braces size={13} />
              Frontend + Backend
            </span>
          ) : null}
        </div>
      </div>

      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns:
            content.groups.length > 1
              ? "repeat(auto-fit, minmax(min(100%, 320px), 1fr))"
              : "minmax(0, 1fr)",
        }}
      >
        {content.groups.map((group) => (
          <article
            className="grid gap-4"
            key={group.title}
            style={{
              padding: "18px 18px 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
            }}
          >
            <div className="grid gap-1">
              <h3
                className="type-body-strong m-0"
                style={{
                  color: "var(--dashboard-text)",
                  fontSize: 18,
                }}
              >
                {group.title}
              </h3>
              <p
                className="type-body-sm m-0"
                style={{
                  color: "var(--dashboard-muted)",
                }}
              >
                {group.description}
              </p>
            </div>

            <div
              className="grid gap-3"
              style={{
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
              }}
            >
              {group.items.map((item) => (
                <SupportBadge key={`${group.title}-${item.name}-${item.subtitle || ""}`} item={item} />
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
