export type SshPublicKeyValidation =
  | { status: "empty" }
  | { status: "valid"; keyType: string; label: string; comment?: string }
  | { status: "invalid"; message: string };

const SUPPORTED_KEY_LABELS: Record<string, string> = {
  "ssh-ed25519": "Ed25519",
  "ssh-rsa": "RSA",
  "ecdsa-sha2-nistp256": "ECDSA-256",
  "ecdsa-sha2-nistp384": "ECDSA-384",
  "ecdsa-sha2-nistp521": "ECDSA-521",
  "sk-ssh-ed25519@openssh.com": "FIDO2 Ed25519",
  "sk-ecdsa-sha2-nistp256@openssh.com": "FIDO2 ECDSA",
};

/**
 * Validates an OpenSSH public key string in real time:
 * - Rejects private keys (-----BEGIN ... PRIVATE KEY-----)
 * - Rejects multi-line input and deprecated ssh-dss
 * - Decodes base64 and verifies the binary OpenSSH wire-format type header matches the prefix
 * - For ssh-ed25519, verifies the public key payload is 32 bytes
 */
export function validateSshPublicKey(raw: string): SshPublicKeyValidation {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { status: "empty" };
  }

  if (/-----BEGIN[\s\S]*PRIVATE KEY-----/i.test(trimmed) || trimmed.startsWith("-----BEGIN")) {
    return {
      status: "invalid",
      message: "This looks like a private key. Never paste a private key — paste your public key (.pub) instead.",
    };
  }

  if (/[\r\n]/.test(trimmed)) {
    return {
      status: "invalid",
      message: "Paste a single OpenSSH public key on one line.",
    };
  }

  const parts = trimmed.split(/\s+/);
  if (parts.length < 2) {
    return {
      status: "invalid",
      message: "Incomplete SSH public key. Expected '<type> <base64-key> [comment]'.",
    };
  }

  const [keyType, base64Body, ...commentParts] = parts;
  if (keyType === "ssh-dss") {
    return {
      status: "invalid",
      message: "ssh-dss (DSA) is deprecated and unsupported. Use ssh-ed25519, ssh-rsa, or ecdsa-sha2-nistp256.",
    };
  }

  const label = SUPPORTED_KEY_LABELS[keyType];
  if (!label) {
    return {
      status: "invalid",
      message: "Unsupported key type. Must start with ssh-ed25519, ssh-rsa, or ecdsa-sha2-nistp256.",
    };
  }

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64Body) || base64Body.length % 4 !== 0) {
    return {
      status: "invalid",
      message: "Invalid base64 encoding in SSH public key.",
    };
  }

  try {
    const binary = atob(base64Body);
    if (binary.length < 16) {
      return {
        status: "invalid",
        message: "SSH public key data is too short or truncated.",
      };
    }

    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const view = new DataView(bytes.buffer);
    const typeLen = view.getUint32(0, false);
    if (typeLen <= 0 || typeLen > 64 || 4 + typeLen > bytes.length) {
      return {
        status: "invalid",
        message: "Malformed OpenSSH public key header.",
      };
    }

    const wireType = new TextDecoder().decode(bytes.slice(4, 4 + typeLen));
    if (wireType !== keyType) {
      return {
        status: "invalid",
        message: `Key prefix (${keyType}) does not match encoded key data (${wireType}).`,
      };
    }

    if (keyType === "ssh-ed25519") {
      const offset = 4 + typeLen;
      if (offset + 4 > bytes.length) {
        return { status: "invalid", message: "Truncated Ed25519 public key." };
      }
      const pubLen = view.getUint32(offset, false);
      if (pubLen !== 32 || offset + 4 + pubLen > bytes.length) {
        return {
          status: "invalid",
          message: "Invalid Ed25519 public key length (expected 32-byte key).",
        };
      }
    }

    const comment = commentParts.join(" ").trim() || undefined;
    return { status: "valid", keyType, label, comment };
  } catch {
    return {
      status: "invalid",
      message: "Could not decode SSH public key base64 payload.",
    };
  }
}
