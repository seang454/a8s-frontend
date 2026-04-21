import type { SectionDividerProps } from "@/types/components";

export function SectionDivider({ color }: SectionDividerProps) {
  return (
    <div className="h-px"
      style={{
        background: `linear-gradient(90deg,transparent,${color},transparent)`,
        margin: "clamp(18px, 3.6vw, 36px) auto",
        maxWidth: "1440px",
        width: "calc(100% - clamp(40px, 12vw, 160px))",
      }}
    />
  );
}
