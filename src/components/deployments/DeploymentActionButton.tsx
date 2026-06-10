import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

export function DeploymentActionButton({
  label,
  href,
  tone = "secondary",
  external = false,
  showArrow = false,
}: {
  label: string;
  href?: string;
  tone?: "primary" | "secondary";
  external?: boolean;
  showArrow?: boolean;
}) {
  const styles =
    tone === "primary"
      ? {
          border: "1px solid transparent",
          backgroundImage:
            "linear-gradient(135deg, var(--primary), var(--secondary))",
          color: "#fff7ed",
        }
      : {
          border:
            "1px solid color-mix(in srgb, var(--dashboard-accent) 32%, var(--dashboard-border) 68%)",
          background: "var(--dashboard-panel)",
          color: "var(--dashboard-text)",
        };

  const content = (
    <>
      {label}
      {showArrow ? <ArrowUpRight size={15} /> : null}
    </>
  );

  const style = {
    minHeight: 40,
    padding: "0 16px",
    borderRadius: borderRadius.sm,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    textDecoration: "none",
    ...styles,
    ...typography.button,
    fontSize: 16,
  } as const;

  if (!href) {
    return (
      <button
        className="cursor-pointer"
        type="button"
        style={{
          ...style,
        }}
      >
        {content}
      </button>
    );
  }

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" style={style}>
        {content}
      </a>
    );
  }

  return (
    <Link href={href} style={style}>
      {content}
    </Link>
  );
}
