import type { SectionDividerProps } from "@/types/components";

export function SectionDivider({ color }: SectionDividerProps) {
  return (
    <div className="h-px"
      style={{
        background: `linear-gradient(90deg,transparent,${color},transparent)`,
        margin: "clamp(18px, 3.6vw, 36px) clamp(20px, 6vw, 80px)",
      }}
    />
  );
}
