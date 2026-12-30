import type { EnterpriseLogEntry } from "@/components/logs/EnterpriseLogViewer";
import { sanitizeLogText } from "@/components/dashboard/workspace-pages/LogsSections.helpers";

/** What a database goes through. Only steps A8S can really see. */
export const DATABASE_DEPLOYMENT_STAGES = [
  "Saving the request",
  "Creating on the cluster",
  "Starting the database",
] as const;

export type DatabaseDeploymentPhase = "running" | "error" | "success";

/** What the backend says while the cluster has not created anything yet. */
const NOTHING_CREATED_YET = [
  "Waiting for the cluster to create the database.",
  "The database was not created on the cluster. Check that Argo CD is running there.",
  "The cluster cannot be reached right now, so A8S does not know whether the database runs.",
];

/** Index of the stage a saved deployment is in. */
export function savedDeploymentStage(statusMessage: string | null | undefined) {
  return !statusMessage || NOTHING_CREATED_YET.includes(statusMessage) ? 1 : 2;
}

/** The backend ends unexpected errors with an id under which the details are in its log. */
export function splitTraceId(message: string | null | undefined) {
  const match = message?.match(/\s*Trace ID:\s*([\w-]{8,})\.?\s*$/i);
  return match
    ? { message: message!.slice(0, match.index).trim(), traceId: match[1] }
    : { message: message?.trim() ?? "", traceId: null };
}

export function logLevelOf(line: string): EnterpriseLogEntry["level"] {
  const text = line.toLowerCase();
  // Usual for a moment while the disk of a new database is being made.
  if (text.includes("failedscheduling") || text.includes("failedattachvolume") || text.includes("failedbinding")) {
    return "warn";
  }
  if (/\berror\b|exception|\bfail(ed|ure)\b|fatal|stops again|was not created|cannot download/.test(text)) {
    return "error";
  }
  if (/\bwarn(ing)?\b|cannot be reached|no room/.test(text)) {
    return "warn";
  }
  return /\bsuccess|completed|finished|\bready\b|is running|\bsaved\b/.test(text) ? "success" : "info";
}

export function formatLogTime(date: Date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/** Lines that already start with their time in brackets keep it. */
export function toLogEntry(line: string, index: number, seenAt: string): EnterpriseLogEntry {
  const stamped = line.match(/^\[(\d{1,2}:\d{2}[^\]]*)\]\s*(.*)$/);
  const message = sanitizeLogText(stamped?.[2] ?? line);
  return {
    id: `database-deployment-${index}`,
    timestamp: stamped?.[1] ?? seenAt,
    level: logLevelOf(message),
    message,
  };
}
