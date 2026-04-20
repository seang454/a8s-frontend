import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const healthPayload = {
  status: "ok",
};

export async function GET() {
  return NextResponse.json(healthPayload, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
