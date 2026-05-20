"use client";

type OAuthPopupMessage = {
  type?: string;
  redirectUrl?: string;
};

export function openGitProviderOAuthPopup(redirectUrl: string) {
  const width = 540;
  const height = 760;
  const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2);
  const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2);
  const popup = window.open(
    redirectUrl,
    "a8s-git-provider-oauth",
    [
      "popup=yes",
      `width=${width}`,
      `height=${height}`,
      `left=${Math.round(left)}`,
      `top=${Math.round(top)}`,
      "resizable=yes",
      "scrollbars=yes",
    ].join(","),
  );

  if (!popup) {
    return false;
  }

  const cleanup = () => {
    window.removeEventListener("message", handleMessage);
  };

  const closePopup = () => {
    try {
      if (!popup.closed) {
        popup.close();
      }
    } catch {
      // Ignore browser restrictions around popup state.
    }
  };

  function handleMessage(event: MessageEvent<OAuthPopupMessage>) {
    if (event.origin !== window.location.origin) {
      return;
    }

    if (event.data?.type !== "a8s:git-provider-oauth-complete") {
      return;
    }

    const nextUrl = event.data.redirectUrl;

    if (!nextUrl) {
      return;
    }

    cleanup();
    closePopup();
    window.location.assign(nextUrl);
  }

  window.addEventListener("message", handleMessage);
  popup.focus();

  return true;
}
