jest.mock("better-auth/crypto", () => ({
  symmetricDecrypt: jest.fn(),
}));

import { symmetricDecrypt } from "better-auth/crypto";
import { hasOAuthProxyStatePackage } from "@/lib/auth-oauth-proxy";

describe("hasOAuthProxyStatePackage", () => {
  const secret = "test-secret-for-oauth-proxy-state";
  const mockedSymmetricDecrypt = symmetricDecrypt as jest.MockedFunction<
    typeof symmetricDecrypt
  >;

  beforeEach(() => {
    mockedSymmetricDecrypt.mockReset();
  });

  it("returns true for decrypted oauth proxy state packages", async () => {
    mockedSymmetricDecrypt.mockResolvedValue(
      JSON.stringify({
        isOAuthProxy: true,
        state: "oauth-state",
        stateCookie: "oauth-state-cookie",
      }),
    );

    await expect(
      hasOAuthProxyStatePackage("encrypted-state", secret),
    ).resolves.toBe(true);

    expect(mockedSymmetricDecrypt).toHaveBeenCalledWith({
      key: secret,
      data: "encrypted-state",
    });
  });

  it("returns false for normal state values and malformed payloads", async () => {
    mockedSymmetricDecrypt.mockResolvedValueOnce(
      JSON.stringify({
        callbackURL: "/dashboard",
        codeVerifier: "abc123",
      }),
    );

    await expect(hasOAuthProxyStatePackage(null, secret)).resolves.toBe(false);
    await expect(hasOAuthProxyStatePackage("normal-state", secret)).resolves.toBe(false);
  });

  it("returns false when decryption fails", async () => {
    mockedSymmetricDecrypt.mockRejectedValue(new Error("decrypt failed"));

    await expect(
      hasOAuthProxyStatePackage("broken-state", secret),
    ).resolves.toBe(false);
  });
});
