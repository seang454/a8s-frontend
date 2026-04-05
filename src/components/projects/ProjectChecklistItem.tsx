import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { typography } from "@/styles/typography";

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
  const content = (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        minHeight: 54,
        padding: "0 16px",
        borderRadius: 14,
        border: checked
          ? "1px solid color-mix(in srgb, #2b7fff 38%, var(--dashboard-border) 62%)"
          : "1px solid var(--dashboard-border)",
        background: checked
          ? "color-mix(in srgb, #2b7fff 18%, var(--dashboard-panel) 82%)"
          : "var(--dashboard-panel)",
      }}
    >
      <span
        style={{
          ...typography.body,
          color: checked ? "#8ec0ff" : "var(--dashboard-text)",
          textDecoration: checked ? "line-through" : "none",
        }}
      >
        {label}
      </span>
      {checked ? <CheckCircle2 size={18} color="#7fb8ff" /> : null}
    </div>
  );

  if (!href) {
    return content;
  }

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        style={{ textDecoration: "none" }}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      href={href}
      style={{ textDecoration: "none" }}
    >
      {content}
    </Link>
  );
}
