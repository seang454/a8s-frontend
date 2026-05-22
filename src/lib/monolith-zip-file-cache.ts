"use client";

const monolithZipFileCache = new Map<string, File>();

export function putMonolithZipFile(file: File) {
  const id = crypto.randomUUID();
  monolithZipFileCache.set(id, file);
  return id;
}

export function getMonolithZipFile(id: string | null | undefined) {
  if (!id) {
    return null;
  }

  return monolithZipFileCache.get(id) ?? null;
}

export function deleteMonolithZipFile(id: string | null | undefined) {
  if (!id) {
    return;
  }

  monolithZipFileCache.delete(id);
}
