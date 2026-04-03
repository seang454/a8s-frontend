const rawPublicAssetPrefix = process.env.NEXT_PUBLIC_PUBLIC_ASSET_PREFIX?.trim()
  || process.env.NEXT_PUBLIC_ASSET_PREFIX?.trim()
  || "";

const PUBLIC_ASSET_PREFIX = rawPublicAssetPrefix.replace(/\/+$/, "");

function getPublicAssetUrl(src: string) {
  if (!src || !PUBLIC_ASSET_PREFIX || !src.startsWith("/")) {
    return src;
  }

  return `${PUBLIC_ASSET_PREFIX}${src}`;
}

export {
  getPublicAssetUrl,
  PUBLIC_ASSET_PREFIX,
};
