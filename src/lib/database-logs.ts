export type DatabaseServerLog = { name: string; log: string };

export type DatabaseLogLine = { server: string; time: string; text: string };

/**
 * The backend sends the last lines again and again, each after its time. Returns those that are new, oldest first, and
 * remembers them in `seen`.
 */
export function takeNewLines(servers: DatabaseServerLog[], seen: Set<string>): DatabaseLogLine[] {
  const lines: DatabaseLogLine[] = [];
  for (const { name, log } of servers) {
    for (const raw of log.split("\n")) {
      const line = raw.trimEnd();
      const key = `${name} ${line}`;
      if (!line || seen.has(key)) continue;
      seen.add(key);
      const [, time, text] = /^(\d{4}-\d\d-\d\dT\S+) ?(.*)$/.exec(line) ?? [null, "", line];
      if (text?.trim()) lines.push({ server: name, time: time ?? "", text });
    }
  }
  return lines.sort((left, right) => left.time.localeCompare(right.time));
}
