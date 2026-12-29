import { isCheckableAppUrl, readAppAnswer, readAppFailure } from "@/lib/app-check";
import { findBuildFailureReason } from "@/lib/jenkins-build-failure";

describe("what the address of an app says", () => {
  it.each([
    [200, "", "online"],
    [302, "", "online"],
    [404, "Cannot GET /", "online"],
    [404, "404 page not found\n", "waiting"],
    [500, "", "error"],
    [502, "", "waiting"],
    [503, "", "waiting"],
    [521, "", "waiting"],
  ])("%s %j is %s", (status, body, state) => {
    expect(readAppAnswer(status, body).state).toBe(state);
  });

  it("knows a certificate that is not ready", () => {
    expect(readAppFailure({ cause: { code: "DEPTH_ZERO_SELF_SIGNED_CERT" } }).state).toBe("certificate");
    expect(readAppFailure({ cause: { code: "ERR_TLS_CERT_ALTNAME_INVALID" } }).state).toBe("certificate");
    expect(readAppFailure({ cause: { code: "ENOTFOUND" } }).state).toBe("waiting");
    expect(readAppFailure(null).state).toBe("waiting");
  });

  it("opens only public web addresses", () => {
    expect(isCheckableAppUrl("https://shop-ws-anna.c-d620b746.example.com")).toBe(true);
    for (const url of ["http://shop.example.com", "https://127.0.0.1", "https://[::1]", "https://2130706433", "https://localhost",
      "https://api.internal", "https://x.svc", "https://shop.example.com:8443", "https://a:b@shop.example.com", "file:///etc/passwd", "", null]) {
      expect(isCheckableAppUrl(url)).toBe(false);
    }
  });
});

describe("why a build failed", () => {
  it("finds the line that matters", () => {
    expect(findBuildFailureReason('x\n#12 7.664 Could not resolve "../a.json" from "src/B.vue"\n#12 7.6 at x\nFinished: FAILURE'))
      .toBe('Could not resolve "../a.json" from "src/B.vue"');
    expect(findBuildFailureReason('ERROR: No app found at the top of the repository, but there is one in "site".\nFinished: FAILURE'))
      .toBe('No app found at the top of the repository, but there is one in "site".');
  });

  it("does not take a command for its error", () => {
    const command = '#9 [builder 6/6] RUN echo "ERROR: The build made no index.html in dist, build, out or www."; exit 1;';
    expect(findBuildFailureReason(`${command}\nFinished: FAILURE`)).toBeNull();
    expect(findBuildFailureReason(`${command}\n[2026-12-29T17:13:44.587Z] #9 0.412 ERROR: The build made no index.html in dist, build, out or www.\n`))
      .toBe("The build made no index.html in dist, build, out or www.");
  });
});
