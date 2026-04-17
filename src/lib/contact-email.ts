import tls, { type TLSSocket } from "node:tls";
import { CONTACT_EMAIL } from "@/data/contactDetails";

type ContactEmailPayload = {
  firstName: string;
  lastName: string;
  email: string;
  message: string;
};

type ContactEmailConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  fromAddress: string;
  fromName: string;
  recipientEmail: string;
  heloHost: string;
  messageIdDomain: string;
  rejectUnauthorized: boolean;
};

type SmtpSocket = TLSSocket;

const smtpTimeoutMs = 12_000;

class ContactEmailConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContactEmailConfigurationError";
  }
}

class ContactEmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContactEmailDeliveryError";
  }
}

function readBooleanEnv(name: string, fallback: boolean) {
  const value = process.env[name]?.trim().toLowerCase();

  if (!value) {
    return fallback;
  }

  return value === "1" || value === "true" || value === "yes";
}

function extractHostname(value: string | null | undefined) {
  const normalized = value?.trim();

  if (!normalized) {
    return null;
  }

  try {
    return new URL(normalized).hostname;
  } catch {
    return normalized
      .replace(/^[a-z]+:\/\//i, "")
      .split("/")[0]
      ?.split(":")[0]
      ?.trim()
      || null;
  }
}

function resolveDefaultMailDomain() {
  return extractHostname(process.env.CONTACT_MAIL_DOMAIN)
    || extractHostname(
      process.env.NEXT_PUBLIC_SITE_URL?.trim()
      || process.env.SITE_URL?.trim(),
    )
    || "localhost";
}

function readContactEmailConfig(): ContactEmailConfig {
  const host = process.env.CONTACT_SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number.parseInt(process.env.CONTACT_SMTP_PORT?.trim() || "465", 10);
  const user = process.env.CONTACT_SMTP_USER?.trim() || "";
  const password = process.env.CONTACT_SMTP_PASSWORD?.trim() || "";
  const fromAddress = process.env.CONTACT_SMTP_FROM?.trim() || user;
  const fromName = process.env.CONTACT_SMTP_FROM_NAME?.trim() || "A8S Contact Form";
  const recipientEmail = process.env.CONTACT_RECIPIENT_EMAIL?.trim() || CONTACT_EMAIL;
  const messageIdDomain = resolveDefaultMailDomain();
  const heloHost =
    extractHostname(process.env.CONTACT_SMTP_HELO_HOST)
    || messageIdDomain;
  const secure = readBooleanEnv("CONTACT_SMTP_SECURE", true);

  if (!user || !password) {
    throw new ContactEmailConfigurationError(
      "Contact email delivery is not configured yet. Add CONTACT_SMTP_USER and CONTACT_SMTP_PASSWORD on the server.",
    );
  }

  if (!Number.isFinite(port) || port <= 0 || port > 65_535) {
    throw new ContactEmailConfigurationError("CONTACT_SMTP_PORT must be a valid port number.");
  }

  if (!secure) {
    throw new ContactEmailConfigurationError("Use secure SMTP with CONTACT_SMTP_SECURE=true and port 465.");
  }

  return {
    host,
    port,
    user,
    password,
    fromAddress,
    fromName,
    recipientEmail,
    heloHost,
    messageIdDomain,
    rejectUnauthorized: readBooleanEnv("CONTACT_SMTP_REJECT_UNAUTHORIZED", true),
  };
}

function sanitizeHeaderValue(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function encodeHeaderValue(value: string) {
  const sanitized = sanitizeHeaderValue(value);

  if (/^[\x20-\x7E]*$/.test(sanitized)) {
    return sanitized;
  }

  return `=?UTF-8?B?${Buffer.from(sanitized, "utf8").toString("base64")}?=`;
}

function formatMailbox(displayName: string, email: string) {
  const encodedName = encodeHeaderValue(displayName);
  const sanitizedEmail = sanitizeHeaderValue(email);

  return encodedName ? `${encodedName} <${sanitizedEmail}>` : sanitizedEmail;
}

function createMessageId(fromAddress: string, fallbackDomain: string) {
  const domain = fromAddress.includes("@")
    ? fromAddress.split("@").at(-1)
    : fallbackDomain;
  const unique = `${Date.now()}.${Math.random().toString(36).slice(2)}`;

  return `<contact.${unique}@${domain}>`;
}

function dotStuff(body: string) {
  return body
    .replace(/\r?\n/g, "\r\n")
    .split("\r\n")
    .map((line) => (line.startsWith(".") ? `.${line}` : line))
    .join("\r\n");
}

function createPlainTextBody(payload: ContactEmailPayload) {
  const fullName = [payload.firstName, payload.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return [
    "New contact message from the A8S website.",
    "",
    `Name: ${fullName || "-"}`,
    `Email: ${payload.email || "-"}`,
    "",
    "Message:",
    payload.message || "-",
  ].join("\n");
}

function createEmailMessage(config: ContactEmailConfig, payload: ContactEmailPayload) {
  const fullName = [payload.firstName, payload.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const subject = fullName
    ? `A8S Contact Request - ${fullName}`
    : "A8S Contact Request";
  const headers = [
    `Date: ${new Date().toUTCString()}`,
    `From: ${formatMailbox(config.fromName, config.fromAddress)}`,
    `To: ${formatMailbox("Autonomous ISTAD", config.recipientEmail)}`,
    `Reply-To: ${formatMailbox(fullName || payload.email, payload.email)}`,
    `Subject: ${encodeHeaderValue(subject)}`,
    `Message-ID: ${createMessageId(config.fromAddress, config.messageIdDomain)}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
  ];

  return dotStuff(`${headers.join("\r\n")}\r\n\r\n${createPlainTextBody(payload)}`);
}

function readSmtpResponse(socket: SmtpSocket) {
  return new Promise<string>((resolve, reject) => {
    let response = "";
    const timeout = setTimeout(() => {
      cleanup();
      reject(new ContactEmailDeliveryError("SMTP server timed out."));
    }, smtpTimeoutMs);

    const cleanup = () => {
      clearTimeout(timeout);
      socket.off("data", onData);
      socket.off("error", onError);
      socket.off("close", onClose);
    };
    const onData = (chunk: Buffer | string) => {
      response += chunk.toString();
      const lines = response.split(/\r?\n/).filter(Boolean);
      const lastLine = lines.at(-1);

      if (lastLine && /^\d{3} /.test(lastLine)) {
        cleanup();
        resolve(response);
      }
    };
    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };
    const onClose = () => {
      cleanup();
      reject(new ContactEmailDeliveryError("SMTP connection closed before the response was complete."));
    };

    socket.on("data", onData);
    socket.once("error", onError);
    socket.once("close", onClose);
  });
}

function assertExpectedResponse(response: string, expectedCodes: number[]) {
  const lastLine = response.split(/\r?\n/).filter(Boolean).at(-1) || "";
  const code = Number.parseInt(lastLine.slice(0, 3), 10);

  if (!expectedCodes.includes(code)) {
    throw new ContactEmailDeliveryError(`Unexpected SMTP response: ${lastLine}`);
  }
}

async function writeSmtpCommand(socket: SmtpSocket, command: string, expectedCodes: number[]) {
  const responsePromise = readSmtpResponse(socket);
  socket.write(`${command}\r\n`);
  const response = await responsePromise;
  assertExpectedResponse(response, expectedCodes);
}

async function connectSmtp(config: ContactEmailConfig) {
  return new Promise<{
    greetingPromise: Promise<string>;
    socket: SmtpSocket;
  }>((resolve, reject) => {
    const socket = tls.connect({
      host: config.host,
      port: config.port,
      servername: config.host,
      rejectUnauthorized: config.rejectUnauthorized,
    });
    const timeout = setTimeout(() => {
      socket.destroy();
      reject(new ContactEmailDeliveryError("SMTP connection timed out."));
    }, smtpTimeoutMs);
    const onError = (error: Error) => {
      clearTimeout(timeout);
      reject(error);
    };

    socket.setEncoding("utf8");
    socket.once("error", onError);
    socket.once("secureConnect", () => {
      clearTimeout(timeout);
      socket.off("error", onError);
      resolve({
        greetingPromise: readSmtpResponse(socket),
        socket,
      });
    });
  });
}

async function sendSmtpEmail(config: ContactEmailConfig, payload: ContactEmailPayload) {
  const { greetingPromise, socket } = await connectSmtp(config);

  try {
    assertExpectedResponse(await greetingPromise, [220]);
    await writeSmtpCommand(socket, `EHLO ${config.heloHost}`, [250]);
    await writeSmtpCommand(
      socket,
      `AUTH PLAIN ${Buffer.from(`\0${config.user}\0${config.password}`, "utf8").toString("base64")}`,
      [235],
    );
    await writeSmtpCommand(socket, `MAIL FROM:<${sanitizeHeaderValue(config.fromAddress)}>`, [250]);
    await writeSmtpCommand(socket, `RCPT TO:<${sanitizeHeaderValue(config.recipientEmail)}>`, [250, 251]);
    await writeSmtpCommand(socket, "DATA", [354]);

    const dataResponsePromise = readSmtpResponse(socket);
    socket.write(`${createEmailMessage(config, payload)}\r\n.\r\n`);
    assertExpectedResponse(await dataResponsePromise, [250]);

    await writeSmtpCommand(socket, "QUIT", [221]).catch(() => undefined);
  } finally {
    socket.destroy();
  }
}

async function sendContactEmail(payload: ContactEmailPayload) {
  const config = readContactEmailConfig();

  await sendSmtpEmail(config, payload);
}

export {
  ContactEmailConfigurationError,
  ContactEmailDeliveryError,
  sendContactEmail,
  type ContactEmailPayload,
};
