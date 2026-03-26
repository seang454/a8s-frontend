import type { SectionDividerProps } from "@/types/components";

export function SectionDivider({ color }: SectionDividerProps) {
  return (
    <div
      style={{
        height: 1,
        background: `linear-gradient(90deg,transparent,${color},transparent)`,
        margin: "0 clamp(20px, 6vw, 80px)",
      }}
    />
  );
}
