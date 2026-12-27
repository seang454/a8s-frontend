import { NextRequest, NextResponse } from "next/server";
import net from "node:net";
import { requireBackendApiSession } from "@/lib/api-security";

/** The one port this test is for. Letting the caller choose would turn it into a port scanner. */
const THANOS_GRPC_PORT = 30901;

export async function POST(req: NextRequest) {
  const sessionResult = await requireBackendApiSession(req);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  try {
    const body = await req.json().catch(() => ({}));
    const rawHost = String(body.host || "").trim();
    const port = THANOS_GRPC_PORT;

    if (!rawHost) {
      return NextResponse.json(
        { reachable: false, error: "Cluster node IP/hostname is required." },
        { status: 400 }
      );
    }

    // Extract hostname/IP if a URL or host:port was passed
    const host = rawHost
      .replace(/^https?:\/\//i, "")
      .split("/")[0]
      .split(":")[0]
      .trim();

    if (!host) {
      return NextResponse.json(
        { reachable: false, error: "Invalid host." },
        { status: 400 }
      );
    }

    const start = Date.now();
    const result = await new Promise<{
      reachable: boolean;
      latencyMs?: number;
      error?: string;
    }>((resolve) => {
      const socket = new net.Socket();
      let settled = false;

      const finish = (res: { reachable: boolean; latencyMs?: number; error?: string }) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        resolve(res);
      };

      socket.setTimeout(3500);
      socket.once("connect", () => {
        finish({ reachable: true, latencyMs: Date.now() - start });
      });
      socket.once("timeout", () => {
        finish({ reachable: false, error: `Connection timed out to ${host}:${port} (firewall/NAT blocked)` });
      });
      socket.once("error", (err: Error) => {
        finish({ reachable: false, error: err.message });
      });

      socket.connect(port, host);
    });

    return NextResponse.json({
      ...result,
      host,
      port,
    });
  } catch (err) {
    return NextResponse.json(
      {
        reachable: false,
        error: err instanceof Error ? err.message : "Failed to test Thanos gRPC",
      },
      { status: 500 }
    );
  }
}
