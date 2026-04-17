import Image from "next/image";
import type { RepoProvider } from "@/data/deployments/deployment-types";
import { borderRadii } from "@/styles/border";

function GitLabMark({ compact }: { compact: boolean }) {
  const size = compact ? 15 : 18;

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M32 57.72L43.72 21.64H20.28L32 57.72Z"
        fill="#E24329"
      />
      <path
        d="M32 57.72L20.28 21.64H3.84L32 57.72Z"
        fill="#FC6D26"
      />
      <path
        d="M3.84 21.64L0.4 32.2C0.08 33.16 0.4 34.28 1.2 34.92L32 57.72L3.84 21.64Z"
        fill="#FCA326"
      />
      <path
        d="M32 57.72L60.8 34.92C61.6 34.28 61.92 33.16 61.6 32.2L58.16 21.64H43.72L32 57.72Z"
        fill="#FC6D26"
      />
      <path
        d="M58.16 21.64L54.72 11.08C54.24 9.64 52.2 9.64 51.72 11.08L43.72 21.64H58.16Z"
        fill="#E24329"
      />
      <path
        d="M20.28 21.64L12.28 11.08C11.8 9.64 9.76 9.64 9.28 11.08L5.84 21.64H20.28Z"
        fill="#E24329"
      />
      <path
        d="M43.72 21.64L38.92 6.92C38.44 5.48 36.4 5.48 35.92 6.92L32 18.88L28.08 6.92C27.6 5.48 25.56 5.48 25.08 6.92L20.28 21.64H43.72Z"
        fill="#FC6D26"
      />
    </svg>
  );
}

export function RepoProviderMark({
  provider,
  compact = false,
}: {
  provider: RepoProvider;
  compact?: boolean;
}) {
  const size = compact ? 30 : 36;
  const iconSize = compact ? 15 : 18;

  return (
    <span className="inline-flex items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius: compact ? borderRadii.sm : borderRadii.md,
        border: "1px solid color-mix(in srgb, var(--dashboard-border) 74%, white 26%)",
        background:
          provider === "gitlab"
            ? "linear-gradient(180deg, color-mix(in srgb, #3d1d13 38%, var(--dashboard-panel) 62%), color-mix(in srgb, #23140d 74%, var(--dashboard-panel) 26%))"
            : "linear-gradient(180deg, color-mix(in srgb, #343a40 50%, var(--dashboard-panel) 50%), color-mix(in srgb, #1b1f24 86%, var(--dashboard-panel) 14%))",
        boxShadow:
          "inset 0 1px 0 color-mix(in srgb, white 9%, transparent), 0 3px 8px color-mix(in srgb, black 8%, transparent)",
        flexShrink: 0,
      }}
    >
      {provider === "gitlab" ? (
        <GitLabMark compact={compact} />
      ) : (
        <Image className="block"
          src="/how_it_work/GitHub_light_dark/GitHub_dark.svg"
          alt="GitHub"
          width={iconSize}
          height={iconSize}
          unoptimized
          style={{
            width: iconSize,
            height: iconSize,
          }}
        />
      )}
    </span>
  );
}
