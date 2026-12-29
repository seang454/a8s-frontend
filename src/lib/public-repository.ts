export type PublicRepositoryAddress = {
  provider: "github" | "gitlab";
  fullName: string;
  /** From an address such as .../tree/dev, which people copy from the browser. */
  branch: string | null;
};

const HOSTS = { "github.com": "github", "www.github.com": "github", "gitlab.com": "gitlab", "www.gitlab.com": "gitlab" } as const;
const PART = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/;

/** Reads the address of a repository on github.com or gitlab.com. Null for anything else: the server opens this address. */
export function parsePublicRepositoryAddress(value: string): PublicRepositoryAddress | null {
  const text = value.trim();
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const provider = HOSTS[url.hostname.toLowerCase() as keyof typeof HOSTS];
  if (!provider || !/^https?:$/.test(url.protocol) || url.port || url.username || url.password) {
    return null;
  }

  let parts: string[];
  try {
    parts = decodeURIComponent(url.pathname).split("/").filter(Boolean);
  } catch {
    return null;
  }
  // GitLab has groups in groups, and a "-" before its own pages
  const end = provider === "github" ? 2 : parts.includes("-") ? parts.indexOf("-") : parts.length;
  const rest = parts.slice(provider === "github" ? 2 : end + 1);
  const names = parts.slice(0, end);
  names.push(...names.splice(-1).map((name) => name.replace(/\.git$/i, "")));
  if (names.length < 2 || !names.every((name) => PART.test(name))) {
    return null;
  }
  return {
    provider,
    fullName: names.join("/"),
    branch: rest[0] === "tree" && rest.length > 1 ? rest.slice(1).join("/") : null,
  };
}

/** The branches in the answer of a Git server, and the one it opens by default. */
export function readBranches(answer: string) {
  return {
    defaultBranch: /symref=HEAD:refs\/heads\/([^\s\0]+)/.exec(answer)?.[1] ?? null,
    branches: new Set([...answer.matchAll(/ refs\/heads\/([^\s\0]+)/g)].map((match) => match[1])),
  };
}
