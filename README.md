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
