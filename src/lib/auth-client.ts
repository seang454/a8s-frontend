"use client";

import { createAuthClient } from "better-auth/react";
import { genericOAuthClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [genericOAuthClient()],
});

export async function signInWithKeycloak(callbackURL = "/dashboard") {
  return authClient.signIn.oauth2({
    providerId: "keycloak",
    callbackURL,
    errorCallbackURL: `/sign-in?error=oauth&redirectTo=${encodeURIComponent(
      callbackURL,
    )}`,
  });
}
