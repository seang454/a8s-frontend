import { symmetricDecrypt } from "better-auth/crypto";

type OAuthProxyStatePackage = {
  isOAuthProxy?: boolean;
  state?: string;
  stateCookie?: string;
};

function isOAuthProxyStatePackage(
  value: unknown,
): value is Required<OAuthProxyStatePackage> {
  return Boolean(
    value
      && typeof value === "object"
      && "isOAuthProxy" in value
      && value.isOAuthProxy === true
      && "state" in value
      && typeof value.state === "string"
      && value.state.length > 0
      && "stateCookie" in value
      && typeof value.stateCookie === "string"
      && value.stateCookie.length > 0,
  );
}

export async function hasOAuthProxyStatePackage(
  state: string | null | undefined,
  secret: string,
) {
  if (!state) {
    return false;
  }

  try {
    const decryptedState = await symmetricDecrypt({
      key: secret,
      data: state,
    });
    const parsedState = JSON.parse(decryptedState) as unknown;

    return isOAuthProxyStatePackage(parsedState);
  } catch {
    return false;
  }
}
