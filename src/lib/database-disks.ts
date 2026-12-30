import { toast } from "sonner";
import { translateNow } from "@/lib/i18n/dashboardCopy";

export const DELETE_DATABASE_NOTE =
  "This deletes the database, its disks and all its data for good. Nobody can bring them back.";
export const DELETE_CLUSTER_NOTE =
  "This deletes the database cluster, its disks and all its data for good. Nobody can bring them back.";

/** The database is gone, but its cluster could not be asked to delete the disks. */
export async function warnAboutKeptDisks(response: Response) {
  if (!response.ok || response.status === 204) return;
  const answer = (await response.clone().json().catch(() => null)) as { disksDeleted?: boolean } | null;
  if (answer?.disksDeleted === false) {
    toast.warning(
      translateNow(
        "The cluster could not be reached, so the disks of this database are still there. Give a new database another name.",
      ),
      { duration: 12000 },
    );
  }
}
