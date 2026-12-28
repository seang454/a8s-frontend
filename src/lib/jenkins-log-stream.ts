import { parseStreamMessage } from "@/lib/monolith-deployment";

type StreamMessage = NonNullable<ReturnType<typeof parseStreamMessage>>;

type JenkinsLogReader = {
  /**
   * More of the log. `fromStart` is true when this is the beginning of the log,
   * so whatever is already shown has to be replaced: every connection sends the log again from the top.
   */
  onLog?: (chunk: string, build: number | null, fromStart: boolean) => void;
  onWaiting?: (message: StreamMessage | null) => void;
  onHeartbeat?: () => void;
  onDone: (message: StreamMessage | null) => void;
  /** The log cannot be read any further. The stream is already closed. */
  onError: (detail: string) => void;
};

const MAX_FAILED_CONNECTIONS = 5;

/** Follows a Jenkins build log until the build ends. Returns a function that stops it. */
export function followJenkinsLog(url: string, reader: JenkinsLogReader) {
  const source = new EventSource(url);
  let fromStart = true;
  let failedConnections = 0;

  const on = (names: string[], handle: (message: StreamMessage | null) => void) => {
    for (const name of names) {
      source.addEventListener(name, (event: Event) => {
        failedConnections = 0;
        handle(parseStreamMessage((event as MessageEvent<string>).data || ""));
      });
    }
  };

  on(["log"], (message) => {
    if (!message?.chunk) {
      return;
    }
    const isStart = fromStart;
    fromStart = false;
    reader.onLog?.(message.chunk, message.build ?? null, isStart);
  });
  on(["queued", "status"], (message) => reader.onWaiting?.(message));
  on(["heartbeat"], () => reader.onHeartbeat?.());
  on(["done", "complete"], (message) => {
    source.close();
    reader.onDone(message);
  });

  source.addEventListener("error", (event: Event) => {
    const data = (event as MessageEvent<string>).data;
    if (data) {
      // Sent by the backend, unlike a lost connection, which carries nothing.
      source.close();
      const message = parseStreamMessage(data);
      reader.onError(message?.detail || message?.message || data);
      return;
    }

    failedConnections += 1;
    fromStart = true;
    // The browser connects again by itself unless the server refused the request.
    if (source.readyState === EventSource.CLOSED || failedConnections > MAX_FAILED_CONNECTIONS) {
      source.close();
      reader.onError("The Jenkins log stream closed before completion.");
    }
  });

  return () => source.close();
}
