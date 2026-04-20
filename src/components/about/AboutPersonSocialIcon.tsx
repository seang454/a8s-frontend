import type { AboutPersonSocialPlatform } from "@/types/about";

export function PersonSocialIcon({
  platform,
}: {
  platform: AboutPersonSocialPlatform;
}) {
  if (platform === "git") {
    return (
      <svg
        viewBox="0 0 24 24"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9 19c-4.5 1.4-4.5-2.4-6.5-3" />
        <path d="M15 22v-3.9a3.35 3.35 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 19 4.77 5.07 5.07 0 0 0 18.91 1S17.73.65 15 2.48a13.38 13.38 0 0 0-6 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.35 3.35 0 0 0 9 18.1V22" />
      </svg>
    );
  }

  if (platform === "linkedin") {
    return (
      <svg
        viewBox="0 0 24 24"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6Z" />
        <path d="M2 9h4v12H2z" />
        <path d="M4 4.5a2 2 0 1 1 0 .01" />
      </svg>
    );
  }

  if (platform === "youtube") {
    return (
      <svg
        viewBox="0 0 24 24"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M22 12c0 1.73-.2 3.46-.61 5.14a2.7 2.7 0 0 1-1.93 1.93C17.78 19.48 15.99 19.68 12 19.68s-5.78-.2-7.46-.61a2.7 2.7 0 0 1-1.93-1.93A22 22 0 0 1 2 12c0-1.73.2-3.46.61-5.14a2.7 2.7 0 0 1 1.93-1.93C6.22 4.52 8.01 4.32 12 4.32s5.78.2 7.46.61a2.7 2.7 0 0 1 1.93 1.93C21.8 8.54 22 10.27 22 12Z" />
        <path d="m10 15.5 5-3.5-5-3.5z" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}
