"use client";

import Image from "next/image";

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
  return (
    <div
      className="flex items-center gap-4 transition-colors group hover:bg-(--dashboard-panel)"
      style={{
        padding: "16px 20px",
        borderRadius: borderRadius.xl,
        background: "var(--dashboard-panel-soft)",
        border: "1px solid var(--dashboard-border-soft)",
        boxShadow: "0 2px 8px var(--dashboard-shadow)",
      }}
    >
      <div 
        className="flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
        style={{
          width: 44,
          height: 44,
          borderRadius: borderRadius.md,
          background: "var(--dashboard-panel)",
          border: "1px solid var(--dashboard-border)",
          boxShadow: "0 2px 4px var(--dashboard-shadow)",
          overflow: "hidden",
        }}
      >
        {item.logoSrc ? (
          <Image
            src={item.logoSrc}
            alt={`${item.name} logo`}
            width={24}
            height={24}
            style={{ width: 24, height: 24, objectFit: "contain" }}
          />
        ) : (
          <span
            style={{
              ...typography.bodyStrong,
              fontSize: 16,
              color: item.accent || "var(--dashboard-accent)",
            }}
          >
            {item.name.charAt(0).toUpperCase()}
          </span>
        )}
      </div>

      <div className="grid gap-1 min-w-0">
        <span
          className="type-body-strong truncate"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 16,
            lineHeight: 1.2,
          }}
        >
          {item.name}
        </span>
        {item.subtitle ? (
          <span
            className="type-caption truncate"
            style={{
              color: "var(--dashboard-muted)",
              fontSize: 16,
            }}
          >
            {item.subtitle}
          </span>
        ) : null}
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
      className="grid gap-6"
      style={{
        padding: "32px 28px",
        borderRadius: borderRadius.xl,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
      }}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <div 
            className="flex items-center justify-center"
            style={{
              width: 32,
              height: 32,
              borderRadius: borderRadius.md,
              background: "var(--dashboard-accent-soft)",
              color: "var(--dashboard-accent)",
              border: "1px solid color-mix(in srgb, var(--dashboard-accent) 20%, transparent)",
            }}
          >
            <Icon size={16} />
          </div>
          <span
            className="type-caption uppercase tracking-[0.1em] font-bold"
            style={{ color: "var(--dashboard-muted)", fontSize: 16 }}
          >
            {content.kicker}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-4 flex-wrap">
          <h2
            className="type-title m-0"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 28,
              letterSpacing: "-0.02em",
            }}
          >
            {content.title}
          </h2>
          
          <p
            className="type-body-sm m-0 max-w-140"
            style={{
              color: "var(--dashboard-muted)",
              lineHeight: 1.5,
              opacity: 0.8,
            }}
          >
            {content.description}
          </p>
        </div>
      </div>

      <div className="grid gap-10">
        {content.groups.map((group) => (
          <div className="grid gap-6" key={group.title}>
            <div className="flex items-center gap-4">
              <h3
                className="type-caption uppercase tracking-[0.2em] font-black"
                style={{
                  color: "var(--dashboard-text)",
                  fontSize: 16,
                  opacity: 0.5,
                  whiteSpace: "nowrap",
                }}
              >
                {group.title}
              </h3>
              <div className="h-px flex-1 bg-(--dashboard-border) opacity-30" />
            </div>

            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
              }}
            >
              {group.items.map((item) => (
                <SupportBadge key={`${group.title}-${item.name}-${item.subtitle || ""}`} item={item} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
