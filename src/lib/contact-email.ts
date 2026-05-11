import net, { type Socket } from "node:net";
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
  secure: boolean;
  allowInsecurePlainAuth: boolean;
  allowUnauthenticated: boolean;
};

type ContactEmailTemplateConfig = {
  fromName: string;
};

type ResendContactEmailConfig = ContactEmailTemplateConfig & {
  apiKey: string;
  apiUrl: string;
  from: string;
  recipientEmail: string;
};

type SmtpSocket = Socket | TLSSocket;

const smtpTimeoutMs = 12_000;

class ContactEmailConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContactEmailConfigurationError";
  }
}

class ContactEmailAuthenticationError extends ContactEmailConfigurationError {
  constructor(message: string) {
    super(message);
    this.name = "ContactEmailAuthenticationError";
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

function readOptionalEnv(...names: string[]) {
  for (const name of names) {
    const value = process.env[name]?.trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveContactEmailProvider() {
  const provider = process.env.CONTACT_EMAIL_PROVIDER?.trim().toLowerCase();

  if (provider === "resend" || provider === "smtp") {
    return provider;
  }

  if (provider) {
    throw new ContactEmailConfigurationError(
      "CONTACT_EMAIL_PROVIDER must be either resend or smtp.",
    );
  }

  return process.env.RESEND_API_KEY?.trim() ? "resend" : "smtp";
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

function isLocalSmtpHost(host: string) {
  const normalized = host.trim().toLowerCase();

  return (
    normalized === "localhost"
    || normalized === "127.0.0.1"
    || normalized === "::1"
    || normalized.endsWith(".local")
  );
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
  const fromAddress = process.env.CONTACT_SMTP_FROM?.trim() || user || CONTACT_EMAIL;
  const fromName = process.env.CONTACT_SMTP_FROM_NAME?.trim() || "A8S Contact Form";
  const recipientEmail = process.env.CONTACT_RECIPIENT_EMAIL?.trim() || CONTACT_EMAIL;
  const messageIdDomain = resolveDefaultMailDomain();
  const heloHost =
    extractHostname(process.env.CONTACT_SMTP_HELO_HOST)
    || messageIdDomain;
  const secure = readBooleanEnv(
    "CONTACT_SMTP_SECURE",
    port === 465,
  );
  const isLocalHost = isLocalSmtpHost(host);
  const allowInsecurePlainAuth = readBooleanEnv(
    "CONTACT_SMTP_ALLOW_INSECURE_AUTH",
    isLocalHost,
  );
  const allowUnauthenticated = readBooleanEnv(
    "CONTACT_SMTP_ALLOW_UNAUTHENTICATED",
    isLocalHost,
  );

  if (!Number.isFinite(port) || port <= 0 || port > 65_535) {
    throw new ContactEmailConfigurationError(
      "CONTACT_SMTP_PORT must be a valid port number.",
    );
  }

  if ((user && !password) || (!user && password)) {
    throw new ContactEmailConfigurationError(
      "Provide both CONTACT_SMTP_USER and CONTACT_SMTP_PASSWORD together.",
    );
  }

  if (!user && !password && !allowUnauthenticated) {
    throw new ContactEmailConfigurationError(
      "Contact email delivery is not configured yet. Add CONTACT_SMTP_USER and CONTACT_SMTP_PASSWORD on the server, or explicitly allow unauthenticated local SMTP.",
    );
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
    rejectUnauthorized: readBooleanEnv(
      "CONTACT_SMTP_REJECT_UNAUTHORIZED",
      !isLocalHost,
    ),
    secure,
    allowInsecurePlainAuth,
    allowUnauthenticated,
  };
}

function readResendContactEmailConfig(): ResendContactEmailConfig {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  const fromName = readOptionalEnv(
    "CONTACT_EMAIL_FROM_NAME",
    "CONTACT_SMTP_FROM_NAME",
  ) || "A8S Contact Form";
  const fallbackFromAddress = readOptionalEnv(
    "CONTACT_EMAIL_FROM_ADDRESS",
    "CONTACT_SMTP_FROM",
  ) || "contact@autonomous-istad.com";
  const from = readOptionalEnv("CONTACT_EMAIL_FROM")
    || formatMailbox(fromName, fallbackFromAddress);
  const recipientEmail = readOptionalEnv(
    "CONTACT_EMAIL_TO",
    "CONTACT_RECIPIENT_EMAIL",
  ) || CONTACT_EMAIL;
  const apiUrl =
    process.env.CONTACT_RESEND_API_URL?.trim()
    || "https://api.resend.com/emails";

  if (!apiKey) {
    throw new ContactEmailConfigurationError(
      "Contact email delivery is not configured yet. Add RESEND_API_KEY on the server.",
    );
  }

  if (!from.includes("@")) {
    throw new ContactEmailConfigurationError(
      'CONTACT_EMAIL_FROM must be a valid sender, for example "A8S <contact@autonomous-istad.com>".',
    );
  }

  if (!recipientEmail.includes("@")) {
    throw new ContactEmailConfigurationError(
      "CONTACT_EMAIL_TO must be a valid recipient email address.",
    );
  }

  return {
    apiKey,
    apiUrl,
    from,
    fromName,
    recipientEmail,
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

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function nl2br(value: string) {
  return escapeHtml(value).replace(/\r?\n/g, "<br />");
}

function createHtmlBody(
  config: ContactEmailTemplateConfig,
  payload: ContactEmailPayload,
) {
  const fullName = [payload.firstName, payload.lastName]
    .filter(Boolean)
    .join(" ")
    .trim() || payload.email;
  const submittedAt = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Phnom_Penh",
  }).format(new Date());
  const replyToHref = `mailto:${encodeURIComponent(payload.email)}`;

  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "  <head>",
    '    <meta charset="UTF-8" />',
    '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    "    <title>A8S Contact Request</title>",
    "  </head>",
    '  <body style="margin:0;padding:32px 18px;background:#f7f3ed;color:#201a16;font-family:Inter,Segoe UI,Arial,sans-serif;">',
    '    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">',
    "      <tr>",
    '        <td align="center">',
    '          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:720px;border-collapse:separate;border-spacing:0;background:#fffdf9;border:1px solid #eee4d8;border-radius:26px;overflow:hidden;box-shadow:0 24px 60px rgba(60,31,10,0.08);">',
    "            <tr>",
    '              <td style="padding:28px 32px 22px;background:linear-gradient(135deg,#fff8f1 0%,#fffdf9 62%,#fff2e6 100%);border-bottom:1px solid #f0e5d8;">',
    '                <div style="display:inline-block;padding:7px 12px;border-radius:999px;background:#fff1e7;color:#f46a17;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;">A8S contact form</div>',
    '                <h1 style="margin:18px 0 8px;font-size:30px;line-height:1.1;font-weight:800;color:#201a16;">New message received</h1>',
    '                <p style="margin:0;font-size:15px;line-height:1.7;color:#6d655d;">A visitor submitted a new contact request through the Autonomous ISTAD website.</p>',
    "              </td>",
    "            </tr>",
    "            <tr>",
    '              <td style="padding:28px 32px 12px;">',
    '                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:0 12px;">',
    "                  <tr>",
    '                    <td style="width:140px;padding:14px 16px;border-radius:18px;background:#faf5ee;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9b9085;">From</td>',
    `                    <td style="padding:14px 18px;border-radius:18px;background:#fff;border:1px solid #eee4d8;font-size:15px;font-weight:600;color:#201a16;">${escapeHtml(fullName)}</td>`,
    "                  </tr>",
    "                  <tr>",
    '                    <td style="width:140px;padding:14px 16px;border-radius:18px;background:#faf5ee;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9b9085;">Reply email</td>',
    `                    <td style="padding:14px 18px;border-radius:18px;background:#fff;border:1px solid #eee4d8;font-size:15px;font-weight:600;color:#201a16;"><a href="${replyToHref}" style="color:#f46a17;text-decoration:none;">${escapeHtml(payload.email)}</a></td>`,
    "                  </tr>",
    "                  <tr>",
    '                    <td style="width:140px;padding:14px 16px;border-radius:18px;background:#faf5ee;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9b9085;">Submitted</td>',
    `                    <td style="padding:14px 18px;border-radius:18px;background:#fff;border:1px solid #eee4d8;font-size:15px;font-weight:600;color:#201a16;">${escapeHtml(submittedAt)}</td>`,
    "                  </tr>",
    "                </table>",
    "              </td>",
    "            </tr>",
    "            <tr>",
    '              <td style="padding:10px 32px 18px;">',
    '                <div style="padding:22px 24px;border:1px solid #eee4d8;border-radius:22px;background:#fff;">',
    '                  <div style="margin-bottom:12px;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9b9085;">Message</div>',
    `                  <div style="font-size:15px;line-height:1.8;color:#2a241f;">${nl2br(payload.message || "-")}</div>`,
    "                </div>",
    "              </td>",
    "            </tr>",
    "            <tr>",
    '              <td style="padding:4px 32px 30px;">',
    `                <a href="${replyToHref}" style="display:inline-block;padding:13px 18px;border-radius:16px;background:#f46a17;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;letter-spacing:0.01em;">Reply to ${escapeHtml(payload.firstName || "sender")}</a>`,
    `                <p style="margin:16px 0 0;font-size:13px;line-height:1.7;color:#8f8478;">Sent automatically by ${escapeHtml(config.fromName)}.</p>`,
    "              </td>",
    "            </tr>",
    "          </table>",
    "        </td>",
    "      </tr>",
    "    </table>",
    "  </body>",
    "</html>",
  ].join("\r\n");
}

function createContactEmailSubject(payload: ContactEmailPayload) {
  const fullName = [payload.firstName, payload.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return fullName
    ? `A8S Contact Request - ${fullName}`
    : "A8S Contact Request";
}

function createEmailMessage(config: ContactEmailConfig, payload: ContactEmailPayload) {
  const fullName = [payload.firstName, payload.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const subject = createContactEmailSubject(payload);
  const boundary = `a8s-contact-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const headers = [
    `Date: ${new Date().toUTCString()}`,
    `From: ${formatMailbox(config.fromName, config.fromAddress)}`,
    `To: ${formatMailbox("Autonomous ISTAD", config.recipientEmail)}`,
    `Reply-To: ${formatMailbox(fullName || payload.email, payload.email)}`,
    `Subject: ${encodeHeaderValue(subject)}`,
    `Message-ID: ${createMessageId(config.fromAddress, config.messageIdDomain)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const plainTextBody = createPlainTextBody(payload);
  const htmlBody = createHtmlBody(config, payload);
  const messageBody = [
    headers.join("\r\n"),
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    plainTextBody,
    "",
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    htmlBody,
    "",
    `--${boundary}--`,
  ].join("\r\n");

  return dotStuff(messageBody);
}

function getLastSmtpLine(response: string) {
  return response.split(/\r?\n/).filter(Boolean).at(-1) || "";
}

function getSmtpResponseCode(response: string) {
  const lastLine = getLastSmtpLine(response);
  return Number.parseInt(lastLine.slice(0, 3), 10);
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
      reject(
        new ContactEmailDeliveryError(
          "SMTP connection closed before the response was complete.",
        ),
      );
    };

    socket.on("data", onData);
    socket.once("error", onError);
    socket.once("close", onClose);
  });
}

function assertExpectedResponse(response: string, expectedCodes: number[]) {
  const code = getSmtpResponseCode(response);
  const lastLine = getLastSmtpLine(response);

  if (!expectedCodes.includes(code)) {
    if (code === 535 || /badcredentials|username and password not accepted/i.test(lastLine)) {
      throw new ContactEmailAuthenticationError(
        "Contact email delivery is not configured with valid SMTP credentials. Update CONTACT_SMTP_USER and CONTACT_SMTP_PASSWORD.",
      );
    }

    throw new ContactEmailDeliveryError(
      `Unexpected SMTP response: ${lastLine}`,
    );
  }
}

async function writeRawSmtpCommand(socket: SmtpSocket, command: string) {
  const responsePromise = readSmtpResponse(socket);
  socket.write(`${command}\r\n`);
  return responsePromise;
}

async function writeSmtpCommand(
  socket: SmtpSocket,
  command: string,
  expectedCodes: number[],
) {
  const response = await writeRawSmtpCommand(socket, command);
  assertExpectedResponse(response, expectedCodes);
  return response;
}

function extractSmtpCapabilities(response: string) {
  return response
    .split(/\r?\n/)
    .filter((line) => /^250[- ]/i.test(line))
    .map((line) => line.slice(4).trim().toUpperCase())
    .filter(Boolean);
}

function responseHasCapability(response: string, capability: string) {
  const upperCapability = capability.trim().toUpperCase();
  return extractSmtpCapabilities(response).some(
    (line) => line === upperCapability || line.startsWith(`${upperCapability} `),
  );
}

function extractAuthMechanisms(response: string) {
  const authLine = extractSmtpCapabilities(response).find((line) =>
    line.startsWith("AUTH "),
  );

  return authLine
    ? authLine
        .slice(5)
        .split(/\s+/)
        .map((value) => value.trim().toUpperCase())
        .filter(Boolean)
    : [];
}

function waitForSocketConnect(socket: SmtpSocket, eventName: "connect" | "secureConnect") {
  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.destroy();
      reject(new ContactEmailDeliveryError("SMTP connection timed out."));
    }, smtpTimeoutMs);

    const cleanup = () => {
      clearTimeout(timeout);
      socket.off(eventName, onConnect);
      socket.off("error", onError);
    };

    const onConnect = () => {
      cleanup();
      resolve();
    };

    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };

    socket.once(eventName, onConnect);
    socket.once("error", onError);
  });
}

async function connectSmtp(config: ContactEmailConfig) {
  const socket = config.secure
    ? tls.connect({
        host: config.host,
        port: config.port,
        servername: config.host,
        rejectUnauthorized: config.rejectUnauthorized,
      })
    : net.connect({
        host: config.host,
        port: config.port,
      });

  socket.setEncoding("utf8");
  await waitForSocketConnect(socket, config.secure ? "secureConnect" : "connect");

  return {
    greetingPromise: readSmtpResponse(socket),
    socket,
  };
}

async function upgradeSocketToTls(socket: SmtpSocket, config: ContactEmailConfig) {
  const tlsSocket = tls.connect({
    socket,
    host: config.host,
    servername: config.host,
    rejectUnauthorized: config.rejectUnauthorized,
  });

  tlsSocket.setEncoding("utf8");
  await waitForSocketConnect(tlsSocket, "secureConnect");
  return tlsSocket;
}

async function sendEhlo(socket: SmtpSocket, heloHost: string) {
  return writeSmtpCommand(socket, `EHLO ${heloHost}`, [250]);
}

async function authenticateWithPlain(
  socket: SmtpSocket,
  user: string,
  password: string,
) {
  const authToken = Buffer.from(`\0${user}\0${password}`, "utf8").toString("base64");
  const response = await writeRawSmtpCommand(socket, `AUTH PLAIN ${authToken}`);
  const code = getSmtpResponseCode(response);

  if (code === 235) {
    return;
  }

  if (code === 334) {
    await writeSmtpCommand(socket, authToken, [235]);
    return;
  }

  if (code === 535 || /badcredentials|username and password not accepted/i.test(getLastSmtpLine(response))) {
    throw new ContactEmailAuthenticationError(
      "Contact email delivery is not configured with valid SMTP credentials. Update CONTACT_SMTP_USER and CONTACT_SMTP_PASSWORD.",
    );
  }

  throw new ContactEmailDeliveryError(
    `SMTP AUTH PLAIN failed: ${getLastSmtpLine(response)}`,
  );
}

async function authenticateWithLogin(
  socket: SmtpSocket,
  user: string,
  password: string,
) {
  await writeSmtpCommand(socket, "AUTH LOGIN", [334]);
  await writeSmtpCommand(
    socket,
    Buffer.from(user, "utf8").toString("base64"),
    [334],
  );
  await writeSmtpCommand(
    socket,
    Buffer.from(password, "utf8").toString("base64"),
    [235],
  );
}

async function authenticateSmtp(
  socket: SmtpSocket,
  config: ContactEmailConfig,
  ehloResponse: string,
) {
  if (!config.user || !config.password) {
    return;
  }

  const authMechanisms = extractAuthMechanisms(ehloResponse);

  if (authMechanisms.includes("PLAIN") || authMechanisms.length === 0) {
    try {
      await authenticateWithPlain(socket, config.user, config.password);
      return;
    } catch (error) {
      if (!authMechanisms.includes("LOGIN")) {
        throw error;
      }
    }
  }

  if (authMechanisms.includes("LOGIN")) {
    await authenticateWithLogin(socket, config.user, config.password);
    return;
  }

  throw new ContactEmailDeliveryError(
    "SMTP server does not advertise a supported authentication method.",
  );
}

async function prepareAuthenticatedSocket(
  socket: SmtpSocket,
  config: ContactEmailConfig,
) {
  let currentSocket = socket;
  let ehloResponse = await sendEhlo(currentSocket, config.heloHost);

  if (!config.secure) {
    if (responseHasCapability(ehloResponse, "STARTTLS")) {
      await writeSmtpCommand(currentSocket, "STARTTLS", [220]);
      currentSocket = await upgradeSocketToTls(currentSocket, config);
      ehloResponse = await sendEhlo(currentSocket, config.heloHost);
    } else if (
      (config.user || config.password)
      && !config.allowInsecurePlainAuth
    ) {
      throw new ContactEmailDeliveryError(
        "SMTP server does not support STARTTLS. Use CONTACT_SMTP_SECURE=true or explicitly allow insecure local SMTP auth.",
      );
    }
  }

  await authenticateSmtp(currentSocket, config, ehloResponse);
  return currentSocket;
}

async function sendSmtpEmail(config: ContactEmailConfig, payload: ContactEmailPayload) {
  const { greetingPromise, socket } = await connectSmtp(config);
  let activeSocket: SmtpSocket = socket;

  try {
    assertExpectedResponse(await greetingPromise, [220]);
    activeSocket = await prepareAuthenticatedSocket(activeSocket, config);

    const envelopeFromAddress = sanitizeHeaderValue(
      config.user || config.fromAddress,
    );

    await writeSmtpCommand(
      activeSocket,
      `MAIL FROM:<${envelopeFromAddress}>`,
      [250],
    );
    await writeSmtpCommand(
      activeSocket,
      `RCPT TO:<${sanitizeHeaderValue(config.recipientEmail)}>`,
      [250, 251],
    );
    await writeSmtpCommand(activeSocket, "DATA", [354]);

    const dataResponsePromise = readSmtpResponse(activeSocket);
    activeSocket.write(`${createEmailMessage(config, payload)}\r\n.\r\n`);
    assertExpectedResponse(await dataResponsePromise, [250]);

    await writeSmtpCommand(activeSocket, "QUIT", [221]).catch(() => undefined);
  } finally {
    activeSocket.destroy();
  }
}

async function parseResendError(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const body = await response.json().catch(() => null) as
      | { message?: unknown; name?: unknown }
      | null;
    const message =
      typeof body?.message === "string"
        ? body.message
        : typeof body?.name === "string"
          ? body.name
          : "";

    return message || response.statusText;
  }

  return (await response.text().catch(() => "")).trim() || response.statusText;
}

async function sendResendEmail(
  config: ResendContactEmailConfig,
  payload: ContactEmailPayload,
) {
  const fullName = [payload.firstName, payload.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const response = await fetch(config.apiUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.from,
      to: [config.recipientEmail],
      reply_to: payload.email,
      subject: createContactEmailSubject(payload),
      text: createPlainTextBody(payload),
      html: createHtmlBody(config, payload),
      tags: [
        {
          name: "source",
          value: "a8s-contact-form",
        },
      ],
      headers: {
        "X-A8S-Contact-Name": sanitizeHeaderValue(fullName || payload.email),
      },
    }),
  });

  if (response.ok) {
    return;
  }

  const errorMessage = await parseResendError(response);

  if (response.status === 401 || response.status === 403) {
    throw new ContactEmailAuthenticationError(
      `Resend rejected the contact email request. Check RESEND_API_KEY and verified sender domain. ${errorMessage}`,
    );
  }

  throw new ContactEmailDeliveryError(
    `Resend could not send the contact email (${response.status}). ${errorMessage}`,
  );
}

async function sendContactEmail(payload: ContactEmailPayload) {
  const provider = resolveContactEmailProvider();

  if (provider === "resend") {
    const config = readResendContactEmailConfig();
    await sendResendEmail(config, payload);
    return;
  }

  const config = readContactEmailConfig();
  await sendSmtpEmail(config, payload);
}

export {
  ContactEmailAuthenticationError,
  ContactEmailConfigurationError,
  ContactEmailDeliveryError,
  sendContactEmail,
  type ContactEmailPayload,
};
