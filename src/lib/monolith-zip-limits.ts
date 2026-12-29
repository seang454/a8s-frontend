// Apart from the file cache, which only exists in the browser: the server needs these too.

/** The same limit as ProjectSourceArchives in the backend. */
export const MAX_ZIP_BYTES = 25 * 1024 * 1024;
export const ZIP_TOO_LARGE_MESSAGE =
  "The ZIP file is larger than 25 MB. Leave out folders such as node_modules, vendor, target and .git.";
