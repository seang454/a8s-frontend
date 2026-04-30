import { NextResponse } from "next/server";
import {
  ContactEmailConfigurationError,
  ContactEmailDeliveryError,
  sendContactEmail,
  type ContactEmailPayload,
} from "@/lib/contact-email";
import { requireTrustedMutationRequest } from "@/lib/request-origin";

export const runtime = "nodejs";

const contactEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanText(value: unknown, maxLength: number) {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

async function parsePayload(request: Request): Promise<ContactEmailPayload | NextResponse> {
  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { message: "Send a valid contact message payload." },
      { status: 400 },
    );
  }

  const payload = body as Record<string, unknown>;
  const firstName = cleanText(payload.firstName, 100);
  const lastName = cleanText(payload.lastName, 100);
  const email = cleanText(payload.email, 254);
  const message = cleanText(payload.message, 4_000);

  if (!firstName || !email || !message) {
    return NextResponse.json(
      { message: "First name, email, and message are required." },
      { status: 400 },
    );
  }

  if (!contactEmailPattern.test(email)) {
    return NextResponse.json(
      { message: "Enter a valid email address." },
      { status: 400 },
    );
  }

  return {
    firstName,
    lastName,
    email,
    message,
  };
}

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const payload = await parsePayload(request);

  if (payload instanceof NextResponse) {
    return payload;
  }

  try {
    await sendContactEmail(payload);

    return NextResponse.json({
      success: true,
      message: "Message sent.",
    });
  } catch (error) {
    const isDebugContactFailure =
      process.env.NODE_ENV !== "production"
      || process.env.CONTACT_EMAIL_DEBUG?.trim().toLowerCase() === "true";

    if (error instanceof ContactEmailConfigurationError) {
      console.error("[contact] email delivery is not configured", error);

      return NextResponse.json(
        { message: error.message },
        { status: 503 },
      );
    }

    if (error instanceof ContactEmailDeliveryError) {
      console.error("[contact] email delivery failed", error);
    } else {
      console.error("[contact] unexpected contact delivery failure", error);
    }

    return NextResponse.json(
      {
        message: isDebugContactFailure && error instanceof Error
          ? error.message
          : "I could not send the message right now. Please try again in a moment.",
      },
      { status: 502 },
    );
  }
}
