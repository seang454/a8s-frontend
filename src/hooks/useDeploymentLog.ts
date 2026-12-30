"use client";

import { useEffect, useState } from "react";
import type { EnterpriseLogEntry } from "@/components/logs/EnterpriseLogViewer";
import { formatLogTime, toLogEntry } from "@/lib/database-deployment-progress";

/**
 * Keeps every line with the time it was first seen. A line counts as new when it was not there the last
 * time, so a state that comes back is logged again.
 */
export function useDeploymentLog(lines: string[]): EnterpriseLogEntry[] {
  const [log, setLog] = useState<{ last: string[]; entries: EnterpriseLogEntry[] }>({ last: [], entries: [] });
  const key = lines.join("\n");

  useEffect(() => {
    const seenAt = formatLogTime(new Date());
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the time a line is seen is only known now
    setLog((previous) => {
      const current = key ? key.split("\n") : [];
      const added = current.filter((line) => !previous.last.includes(line));
      return {
        last: current,
        entries: added.length
          ? [...previous.entries, ...added.map((line, i) => toLogEntry(line, previous.entries.length + i, seenAt))]
          : previous.entries,
      };
    });
  }, [key]);

  return log.entries;
}
