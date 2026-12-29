import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { resolveBackendUserSession } from "@/lib/live-project-route";
import { parsePublicRepositoryAddress, readBranches } from "@/lib/public-repository";
import type { RepositoryListItem } from "@/store/slices/repo-import-slice";

const MAX_ANSWER_BYTES = 4_000_000;

async function readText(response: Response) {
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  let text = "";
  while (reader && text.length < MAX_ANSWER_BYTES) {
    const { done, value } = await reader.read();
    if (done) return text;
    text += decoder.decode(value, { stream: true });
  }
  await reader?.cancel();
  return text;
}

/** Looks a public repository up the way Git does, so no account and no API limit is involved. */
export async function GET(request: Request) {
  const address = parsePublicRepositoryAddress(new URL(request.url).searchParams.get("url") ?? "");
  if (!address) {
    return NextResponse.json(
      { message: "Enter the address of a repository on github.com or gitlab.com, for example https://github.com/laravel/laravel." },
      { status: 400 },
    );
  }

  const session = await resolveBackendUserSession(await headers());
  if (!session.ok) {
    return session.response;
  }

  const site = `https://${address.provider}.com`;
  try {
    let fullName = address.fullName;
    let response: Response;
    for (let step = 0; ; step++) {
      response = await fetch(`${site}/${fullName}.git/info/refs?service=git-upload-pack`, {
        cache: "no-store",
        // By hand, because only a new name on the same site may be followed
        redirect: "manual",
        signal: AbortSignal.timeout(15000),
      });
      const moved = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
      if (!moved || step === 3) break;
      const target = new URL(moved, site);
      const next = target.origin === site ? parsePublicRepositoryAddress(`${site}${target.pathname.replace(/\/info\/refs$/, "")}`) : null;
      if (!next) break;
      fullName = next.fullName;
    }
    if (response.status === 401 || response.status === 403 || response.status === 404) {
      return NextResponse.json(
        { message: "This repository does not exist or is private. Connect your account to use a private repository." },
        { status: 404 },
      );
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const { defaultBranch, branches } = readBranches(await readText(response));
    if (!defaultBranch && branches.size === 0) {
      return NextResponse.json({ message: "This repository is empty." }, { status: 422 });
    }
    const branch = address.branch && branches.has(address.branch) ? address.branch : (defaultBranch ?? [...branches][0]);
    return NextResponse.json({
      provider: address.provider,
      id: null,
      name: fullName.split("/").at(-1)!,
      fullName,
      htmlUrl: `${site}/${fullName}`,
      cloneUrl: `${site}/${fullName}.git`,
      defaultBranch: branch,
      privateRepo: false,
    } satisfies RepositoryListItem);
  } catch {
    return NextResponse.json({ message: "Could not reach the repository right now. Please try again." }, { status: 503 });
  }
}
