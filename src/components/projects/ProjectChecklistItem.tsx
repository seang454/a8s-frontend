"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function ProjectChecklistItem({
  label,
  checked = false,
  href,
  external = false,
}: {
  label: string;
  checked?: boolean;
  href?: string;
  external?: boolean;
}) {
  const { t } = useDashboardI18n();
  const content = (
    <div className="flex items-center justify-between gap-3 min-h-13.5 rounded-3.5"
      style={{
        padding: "0 16px",
        border: checked
          ? "1px solid color-mix(in srgb, #2b7fff 38%, var(--dashboard-border) 62%)"
          : "1px solid var(--dashboard-border)",
        background: checked
          ? "color-mix(in srgb, #2b7fff 18%, var(--dashboard-panel) 82%)"
          : "var(--dashboard-panel)",
      }}
    >
      <span className="type-body"
        style={{
          color: checked ? "#8ec0ff" : "var(--dashboard-text)",
          textDecoration: checked ? "line-through" : "none",
        }}
      >
        {t(label)}
      </span>
      {checked ? <CheckCircle2 size={18} color="#7fb8ff" /> : null}
    </div>
  );

  if (!href) {
    return content;
  }

  if (external) {
    return (
      <a className="no-underline"
        href={href}
        target="_blank"
        rel="noreferrer"
      >
        {content}
      </a>
    );
  }

  return (
    <Link className="no-underline"
      href={href}
    >
      {content}
    </Link>
  );
}
