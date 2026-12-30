import type { DatabaseDeploymentSizeProfile } from "@/types/database-deployment";

/** The saved size; databases from before it was saved are known by the disk they got with it. */
export function currentSizeProfile(
  profile: string | null | undefined,
  storageSize: string | null | undefined,
  disks: Record<"small" | "medium", string[]>,
): DatabaseDeploymentSizeProfile {
  const saved = profile?.split("_")[0].toLowerCase();
  if (saved === "small" || saved === "medium" || saved === "large") {
    return saved;
  }
  const disk = (storageSize || "").trim().toLowerCase();
  return disks.small.includes(disk) ? "small" : disks.medium.includes(disk) ? "medium" : "large";
}
