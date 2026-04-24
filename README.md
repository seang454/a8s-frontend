# Quick Guide

This project uses shared tokens for color, font, typography, and homepage translation.

## Color

Main files:
- `src/app/globals.css`
- `src/styles/colors.ts`

Change brand colors in `src/app/globals.css`:

```css
:root {
  --primary: #f97316;
  --secondary: #dc2626;
}
```

Use in code:

```tsx
import { brandColors, brandGradients, themeColors } from "@/styles/colors";

color: brandColors.primary
background: brandGradients.diagonal
borderColor: themeColors.borderStrong
```

Use in class names:

```tsx
className="text-primary bg-page border-line"
className="bg-brand-gradient text-content"
```

## Font

Main files:
- `src/app/layout.tsx`
- `src/app/globals.css`

Current setup:
- English font: `Poppins`
- Khmer font: `Koh Santepheap`

The page switches font automatically by language.

If you want to change font weights or language font behavior, edit:
- `src/app/layout.tsx`
- `src/app/globals.css`

## Typography

Main files:
- `src/app/globals.css`
- `src/styles/typography.ts`

Use in code:

```tsx
import { fontWeights, typography } from "@/styles/typography";

<h1 style={typography.display}>Title</h1>
<p style={typography.body}>Paragraph</p>
<span style={{ fontWeight: fontWeights.semibold }}>Label</span>
```

Use in class names:

```tsx
className="type-display"
className="type-title"
className="type-body"
className="weight-semibold"
```

Main tokens:
- `display`
- `title`
- `cardTitle`
- `bodyLg`
- `body`
- `bodyStrong`
- `bodySm`
- `caption`
- `eyebrow`
- `button`

Weight tokens:
- `regular`
- `medium`
- `semibold`
- `bold`
- `extrabold`
- `black`

## Translation

Homepage translation files:
- `public/locales/en/home.json`
- `public/locales/km/home.json`

If you want to change homepage text:
1. Edit English in `public/locales/en/home.json`
2. Edit Khmer in `public/locales/km/home.json`

The homepage language switch reads from those files.

For text rendering:
- Khmer text uses Khmer font
- English text uses Poppins
- mixed text is handled by `src/components/LocalizedText.tsx`

Use `LocalizedText` for translated JSON text:

```tsx
import { LocalizedText } from "@/components/LocalizedText";

<LocalizedText text={messages.hero.badge} />
<LocalizedText text={messages.footer.tagline} />
<LocalizedText text={item.label} />
```

Rule:
- use `LocalizedText` for text coming from `home.json`
- no need to use it for icons or non-text values

## Rule

For consistency:
1. Change design tokens in `src/app/globals.css`
2. Use `@/styles/colors` for color
3. Use `@/styles/typography` for text
4. Edit `public/locales/en/home.json` and `public/locales/km/home.json` for homepage translation

## Backend API Base URL

Backend fetch helpers read the backend origin from env instead of hard-coding it in the helper:

- `NEXT_PUBLIC_BACKEND_API_BASE_URL` for calls that can run in the browser
- `BACKEND_API_BASE_URL` as an optional server-side override

Example local value:

```env
NEXT_PUBLIC_BACKEND_API_BASE_URL=http://localhost:8080
```

Production deploy reads the multi-line GitHub secret `ENV_PRODUCTION`, not the
local ignored `.env.production` file. Set `BACKEND_API_BASE_URL` in that secret
to the Spring Boot backend origin reachable from the frontend container.

## OAuth Proxy

The Better Auth OAuth proxy wiring is environment-driven:

- `BETTER_AUTH_URL` is the current environment URL
- `BETTER_AUTH_PROXY_PRODUCTION_URL` is the fixed production auth domain used for preview proxy flows
- `BETTER_AUTH_TRUSTED_ORIGINS` is a comma-separated allowlist for approved callback origins

Important note:
- in the installed Better Auth version used by this repo, the OAuth proxy does not expose a separate proxy-only secret option
- the proxy encryption uses the main `BETTER_AUTH_SECRET`, so every environment participating in the proxy flow must share the same `BETTER_AUTH_SECRET`

Production example:

```env
BETTER_AUTH_URL=https://autonomous-istad.com
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
BETTER_AUTH_TRUSTED_ORIGINS=https://autonomous-istad.com
BACKEND_API_BASE_URL=https://api.autonomous-istad.com
NEXT_PUBLIC_BACKEND_API_BASE_URL=https://api.autonomous-istad.com
```

For non-destructive secret rotation, add `BETTER_AUTH_SECRETS` with the newest
version first and keep `BETTER_AUTH_SECRET` as the legacy fallback during the
rotation window:

```env
BETTER_AUTH_SECRETS=1:replace-with-new-current-secret,0:replace-with-previous-secret
```

Preview proxy example:

```env
BETTER_AUTH_URL=https://preview.example.com
BETTER_AUTH_SECRET=replace-with-the-same-secret-used-by-production
BETTER_AUTH_PROXY_PRODUCTION_URL=https://autonomous-istad.com
BETTER_AUTH_TRUSTED_ORIGINS=https://preview.example.com
```

Do not include `http://localhost:3000` in a production auth instance's trusted
origins. Local development should normally omit `BETTER_AUTH_PROXY_PRODUCTION_URL`
and use the local Keycloak callback URL directly.

## Contact Config

Public contact details live in the normal data file:

- `src/data/contactDetails.ts`

The SMTP sender flow still uses env for the operational mail-domain strings:

- `CONTACT_MAIL_DOMAIN` for Message-ID fallback domain
- `CONTACT_SMTP_HELO_HOST` for the SMTP `EHLO` hostname

## GitHub Repo Auth

To use refreshable GitHub App user tokens for the repository picker:

1. Set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` to your GitHub App client credentials
2. Set `GITHUB_USE_APP_USER_TOKENS=true`
3. In the GitHub App settings, enable `Optional Features > User-to-server token expiration`
4. Grant only the permissions you need:
   - `Account permissions > Email addresses: Read-only`
   - `Repository permissions > Metadata: Read-only` for repository listing
   - `Repository permissions > Webhooks: Read & write` only if you later create GitHub webhooks through the API

In this mode, Better Auth stores the GitHub refresh token in the local auth database and refreshes the user access token automatically when it expires.
