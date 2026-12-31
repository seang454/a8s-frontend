function safeNumber(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/**
 * Round numbers for an axis from zero up to the largest value.
 * @param base 1024 for bytes, 1000 for everything else
 */
export function niceTicks(largest: number, base: 1000 | 1024) {
  if (!(largest > 0)) return [0, 1];
  const wanted = largest / 3;
  const unit = base ** Math.floor(Math.log(wanted) / Math.log(base));
  const size = wanted / unit;
  const step = unit * ([1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((nice) => nice >= size) ?? base);
  return Array.from({ length: Math.ceil(largest / step - 1e-9) + 1 }, (_, index) => index * step);
}

/** For labels in a chart: no needless ".0", and never broken over two lines. */
export function compactLabel(text: string) {
  return text.replace(/\.0(?=\s|m$)/, "").replace(/\s/g, "\u00a0");
}

export function formatCpu(value: number | null | undefined) {
  const cpu = safeNumber(value);
  if (cpu < 1) {
    // Small apps use only a few thousandths of a core, where rounding would hide every change.
    const milli = cpu * 1000;
    return `${milli > 0 && milli < 10 ? milli.toFixed(1) : Math.round(milli)}m`;
  }
  return `${cpu.toFixed(cpu >= 10 ? 0 : 2)} cores`;
}

export function formatBytes(value: number | null | undefined) {
  const bytes = safeNumber(value);
  if (bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  const index = Math.min(Math.max(Math.floor(Math.log(bytes) / Math.log(1024)), 0), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}
