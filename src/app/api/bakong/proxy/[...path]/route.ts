import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const BAKONG_BASE_URL = "https://api-bakong.nbc.gov.kh";
const PROXY_SECRET_KEY = process.env.BAKONG_PROXY_SECRET_KEY || "default-unsafe-secret";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    // Await context.params to support Next.js 15+ changes where params is a Promise
    const params = await context.params;
    const pathArray = Array.isArray(params?.path) ? params.path : [params?.path].filter(Boolean);
    const targetPath = pathArray.join("/");
    const targetUrl = `${BAKONG_BASE_URL}/${targetPath}`;

    // Security Verification (HMAC & Timestamp)
    const signature = req.headers.get("X-Signature");
    const timestampStr = req.headers.get("X-Timestamp");

    if (!signature || !timestampStr) {
      return NextResponse.json({ error: "Missing security headers" }, { status: 401 });
    }

    const timestamp = parseInt(timestampStr, 10);
    const now = Date.now();
    
    // Reject requests older than 60 seconds (Replay Protection)
    if (Math.abs(now - timestamp) > 60000) {
      return NextResponse.json({ error: "Request timestamp expired" }, { status: 401 });
    }

    const bodyText = await req.text();

    // Verify HMAC
    const dataToSign = `${timestamp}.${bodyText}`;
    const expectedSignature = crypto
      .createHmac("sha256", PROXY_SECRET_KEY)
      .update(dataToSign)
      .digest("base64");

    if (signature !== expectedSignature) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }

    // Forward the request
    const headers = new Headers();
    headers.set("Content-Type", req.headers.get("Content-Type") || "application/json");
    
    // Comprehensive browser headers to bypass CloudFront WAF Bot Control
    headers.set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
    headers.set("Accept", "application/json, text/plain, */*");
    headers.set("Accept-Language", "en-US,en;q=0.9");
    headers.set("Sec-Ch-Ua", "\"Not_A Brand\";v=\"8\", \"Chromium\";v=\"120\", \"Google Chrome\";v=\"120\"");
    headers.set("Sec-Ch-Ua-Mobile", "?0");
    headers.set("Sec-Ch-Ua-Platform", "\"Windows\"");
    headers.set("Sec-Fetch-Dest", "empty");
    headers.set("Sec-Fetch-Mode", "cors");
    headers.set("Sec-Fetch-Site", "cross-site");
    headers.set("Origin", "https://api-bakong.nbc.gov.kh");
    headers.set("Referer", "https://api-bakong.nbc.gov.kh/");
    
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      headers.set("Authorization", authHeader);
    }

    const response = await fetch(targetUrl, {
      method: "POST",
      headers,
      body: bodyText,
    });

    const responseData = await response.text();

    const responseHeaders = new Headers(response.headers);
    responseHeaders.delete("content-encoding");
    responseHeaders.delete("content-length");
    responseHeaders.delete("transfer-encoding");

    return new NextResponse(responseData, {
      status: response.status,
      headers: responseHeaders,
    });

  } catch (error) {
    console.error("Bakong Proxy Error:", error);
    return NextResponse.json({ error: "Internal Proxy Error" }, { status: 500 });
  }
}
