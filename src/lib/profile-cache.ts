import type { ProfileSnapshot } from "@/types/profile";

type ProfileCacheEnvelope = {
  cachedAt: number;
  snapshot: ProfileSnapshot;
};

const profileCacheKeyPrefix = "a8s.profile.snapshot.";
const profileCacheTtlMs = 1000 * 60 * 30;

function getProfileCacheStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function buildProfileCacheKey(cacheUserId: string) {
  return `${profileCacheKeyPrefix}${encodeURIComponent(cacheUserId)}`;
}

function normalizeCacheUserId(cacheUserId: string | null | undefined) {
  return cacheUserId?.trim() || "";
}

function isFreshProfileEnvelope(envelope: ProfileCacheEnvelope) {
  return Date.now() - envelope.cachedAt < profileCacheTtlMs;
}

export function readCachedProfileSnapshot(cacheUserId: string | null | undefined) {
  const normalizedUserId = normalizeCacheUserId(cacheUserId);

  const storage = getProfileCacheStorage();

  if (!normalizedUserId || !storage) {
    return null;
  }

  const cacheKey = buildProfileCacheKey(normalizedUserId);
  let rawValue: string | null = null;

  try {
    rawValue = storage.getItem(cacheKey);
  } catch {
    return null;
  }

  if (!rawValue) {
    return null;
  }

  try {
    const envelope = JSON.parse(rawValue) as Partial<ProfileCacheEnvelope>;

    if (
      !envelope
      || typeof envelope.cachedAt !== "number"
      || !envelope.snapshot
      || !isFreshProfileEnvelope(envelope as ProfileCacheEnvelope)
    ) {
      storage.removeItem(cacheKey);
      return null;
    }

    return envelope.snapshot as ProfileSnapshot;
  } catch {
    storage.removeItem(cacheKey);
    return null;
  }
}

export function writeCachedProfileSnapshot(
  cacheUserId: string | null | undefined,
  snapshot: ProfileSnapshot,
) {
  const normalizedUserId = normalizeCacheUserId(cacheUserId);

  const storage = getProfileCacheStorage();

  if (!normalizedUserId || !storage) {
    return;
  }

  const envelope: ProfileCacheEnvelope = {
    cachedAt: Date.now(),
    snapshot,
  };

  try {
    storage.setItem(
      buildProfileCacheKey(normalizedUserId),
      JSON.stringify(envelope),
    );
  } catch {
    // Cache should never block the profile UI if browser storage is unavailable.
  }
}
