import { parsePublicRepositoryAddress, readBranches } from "@/lib/public-repository";

describe("the address of a public repository", () => {
  it.each([
    ["https://github.com/laravel/laravel", "github", "laravel/laravel", null],
    ["  github.com/laravel/laravel/  ", "github", "laravel/laravel", null],
    ["http://www.github.com/laravel/laravel.git", "github", "laravel/laravel", null],
    ["https://github.com/a/b/tree/feature/x", "github", "a/b", "feature/x"],
    ["https://github.com/a/b/blob/main/README.md?plain=1#top", "github", "a/b", null],
    ["https://github.com/vercel/next.js", "github", "vercel/next.js", null],
    ["https://gitlab.com/group/sub/app", "gitlab", "group/sub/app", null],
    ["https://gitlab.com/group/app/-/tree/dev?ref_type=heads", "gitlab", "group/app", "dev"],
  ])("reads %s", (value, provider, fullName, branch) => {
    expect(parsePublicRepositoryAddress(value)).toEqual({ provider, fullName, branch });
  });

  it.each([
    "", "laravel", "https://github.com/laravel", "https://bitbucket.org/a/b", "https://github.com.evil.test/a/b", "https://evil.test/github.com/a/b",
    "https://github.com@evil.test/a/b", "https://user:pass@github.com/a/b", "https://github.com:8443/a/b", "git@github.com:a/b.git", "ssh://github.com/a/b",
    "file:///etc/passwd", "http://127.0.0.1/a/b", "https://github.com/../..", "https://github.com/a/%2e%2e%2fb", "https://github.com/-x/b", "https://github.com/a/b%0d%0ac",
    "https://github.com/%",
  ])("refuses %j", (value) => {
    expect(parsePublicRepositoryAddress(value)).toBeNull();
  });

  it("finds the branches", () => {
    const answer = "001e# service=git-upload-pack\n0000015eaaaa HEAD\0multi_ack symref=HEAD:refs/heads/13.x agent=git\n003faaaa refs/heads/13.x\n003fbbbb refs/heads/feature/x\n003fcccc refs/tags/v1\n0000";
    expect(readBranches(answer)).toEqual({ defaultBranch: "13.x", branches: new Set(["13.x", "feature/x"]) });
    expect(readBranches("0000")).toEqual({ defaultBranch: null, branches: new Set() });
  });
});
