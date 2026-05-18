import { ScanProgress } from "@/types/micro-import-content";

interface ScanProgressBannerProps {
  progress: ScanProgress;
  fallbackLabel?: string;
}

export function ScanProgressBanner({
  progress,
  fallbackLabel = "selected repositories",
}: ScanProgressBannerProps) {
  return (
    <div className="grid gap-2 rounded-3xl border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_44%,var(--dashboard-panel)_56%)] p-4">
      <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-accent)">
        Scan progress
      </span>
      <span className="text-[16px] font-semibold text-(--dashboard-text)">
        Scanning {progress.repository || fallbackLabel}
      </span>
      <span className="text-[13px] text-(--dashboard-muted)">
        Step {progress.current} of {progress.total}
      </span>
    </div>
  );
}