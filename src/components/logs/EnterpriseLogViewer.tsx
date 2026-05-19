"use client";

import { useMemo } from "react";
import { LogViewer } from "@patternfly/react-log-viewer";

export type EnterpriseLogEntry = {
  id: string;
  timestamp?: string;
  level: "info" | "warn" | "error" | "success";
  source?: string;
  pod?: string;
  message: string;
};

type EnterpriseLogViewerProps = {
  entries: EnterpriseLogEntry[];
  height?: number | string;
  wrapText?: boolean;
  showTimestamps?: boolean;
  showSource?: boolean;
  follow?: boolean;
};

const ANSI_RESET = "\u001b[0m";
const ANSI_DIM = "\u001b[2m";
const ANSI_BOLD = "\u001b[1m";
const ANSI_LEVEL: Record<EnterpriseLogEntry["level"], string> = {
  error: "\u001b[91m",
  warn: "\u001b[93m",
  success: "\u001b[92m",
  info: "\u001b[94m",
};

function formatLevel(level: EnterpriseLogEntry["level"]) {
  switch (level) {
    case "error":
      return "ERR";
    case "warn":
      return "WRN";
    case "success":
      return "OK ";
    default:
      return "INF";
  }
}

function formatEntry(
  entry: EnterpriseLogEntry,
  showTimestamps: boolean,
  showSource: boolean,
) {
  const parts: string[] = [];
  const source = entry.source || entry.pod;

  if (showTimestamps && entry.timestamp) {
    parts.push(`${ANSI_DIM}${entry.timestamp}${ANSI_RESET}`);
  }

  if (showSource && source) {
    parts.push(`${ANSI_DIM}${source}${ANSI_RESET}`);
  }

  parts.push(`${ANSI_BOLD}${ANSI_LEVEL[entry.level]}${formatLevel(entry.level)}${ANSI_RESET}`);
  parts.push(`${ANSI_LEVEL[entry.level]}${entry.message}${ANSI_RESET}`);

  return parts.join("  ");
}

export function EnterpriseLogViewer({
  entries,
  height = 420,
  wrapText = true,
  showTimestamps = true,
  showSource = true,
  follow = true,
}: EnterpriseLogViewerProps) {
  const data = useMemo(
    () => entries.map((entry) => formatEntry(entry, showTimestamps, showSource)),
    [entries, showSource, showTimestamps],
  );

  return (
    <div className="a8s-log-viewer">
      <LogViewer
        data={data}
        hasLineNumbers
        height={height}
        isTextWrapped={wrapText}
        overScanCount={16}
        scrollToRow={follow && data.length > 0 ? data.length - 1 : undefined}
        theme="dark"
        useAnsiClasses
      />
    </div>
  );
}
