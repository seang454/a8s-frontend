import type { GitTreeEntry } from "@/lib/github-microservice-detector";

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_DIR_SIGNATURE = 0x02014b50;
const MAX_EOCD_SEARCH_WINDOW = 65557; // 65535 max comment + 22 byte EOCD header

function findEndOfCentralDirectory(buffer: Buffer): number {
  const minOffset = Math.max(0, buffer.length - MAX_EOCD_SEARCH_WINDOW);
  for (let offset = buffer.length - 22; offset >= minOffset; offset -= 1) {
    if (buffer.readUInt32LE(offset) === EOCD_SIGNATURE) {
      return offset;
    }
  }
  return -1;
}

/**
 * Reads all file paths from a ZIP archive's Central Directory without
 * decompressing entries or writing to disk. Strips a single common top-level
 * wrapper directory (e.g. GitHub "Download ZIP" `repo-main/` prefix) when present.
 */
export function readZipFileTree(buffer: Buffer): GitTreeEntry[] {
  if (buffer.length < 22) {
    throw new Error("The uploaded file is not a valid ZIP archive.");
  }

  const eocdOffset = findEndOfCentralDirectory(buffer);
  if (eocdOffset === -1) {
    throw new Error("Could not find ZIP central directory. Make sure the file is a valid .zip archive.");
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const centralDirSize = buffer.readUInt32LE(eocdOffset + 12);
  const centralDirOffset = buffer.readUInt32LE(eocdOffset + 16);

  if (centralDirOffset + centralDirSize > buffer.length) {
    throw new Error("The ZIP archive appears truncated or corrupted.");
  }

  const rawPaths: string[] = [];
  let cursor = centralDirOffset;
  const end = centralDirOffset + centralDirSize;

  for (let i = 0; i < totalEntries && cursor + 46 <= end; i += 1) {
    const signature = buffer.readUInt32LE(cursor);
    if (signature !== CENTRAL_DIR_SIGNATURE) {
      break;
    }

    const fileNameLength = buffer.readUInt16LE(cursor + 28);
    const extraFieldLength = buffer.readUInt16LE(cursor + 30);
    const fileCommentLength = buffer.readUInt16LE(cursor + 32);

    const nameStart = cursor + 46;
    const nameEnd = nameStart + fileNameLength;
    if (nameEnd > buffer.length) {
      break;
    }

    const rawName = buffer
      .subarray(nameStart, nameEnd)
      .toString("utf8")
      .replace(/\\/g, "/")
      .replace(/^\/+/, "");

    cursor = nameEnd + extraFieldLength + fileCommentLength;

    if (!rawName || rawName.endsWith("/")) {
      continue;
    }
    if (rawName.startsWith("__MACOSX/") || rawName.includes("/__MACOSX/")) {
      continue;
    }
    if (rawName.endsWith("/.DS_Store") || rawName === ".DS_Store") {
      continue;
    }

    rawPaths.push(rawName);
  }

  if (rawPaths.length === 0) {
    return [];
  }

  // Strip single common wrapper directory (e.g., "my-repo-master/service-a/pom.xml" -> "service-a/pom.xml")
  const firstSegment = rawPaths[0].split("/")[0];
  const hasSingleWrapper =
    Boolean(firstSegment)
    && rawPaths.every(
      (entryPath) =>
        entryPath.includes("/") && entryPath.startsWith(`${firstSegment}/`),
    );

  const normalizedPaths = hasSingleWrapper
    ? rawPaths.map((entryPath) => entryPath.slice(firstSegment.length + 1))
    : rawPaths;

  return normalizedPaths
    .filter((entryPath) => entryPath.length > 0)
    .map((entryPath) => ({
      path: entryPath,
      type: "blob",
    }));
}
