type SectionDividerProps = {
  color: string;
};

export function SectionDivider({ color }: SectionDividerProps) {
  return (
    <div
      style={{
        height: 1,
        background: `linear-gradient(90deg,transparent,${color},transparent)`,
        margin: "0 80px",
      }}
    />
  );
}
