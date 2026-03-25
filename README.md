# Design Tokens Quick Guide

This project uses shared color and typography tokens so you can keep the UI consistent.

## Colors

Main color config:
- `src/app/globals.css`
- `src/styles/colors.ts`

Change the brand colors in `src/app/globals.css`:

```css
:root {
  --primary: #f97316;
  --secondary: #dc2626;
}
```

Use colors in React inline styles:

```tsx
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
} from "@/styles/colors";

color: brandColors.primary
background: brandGradients.diagonal
borderColor: themeColors.borderStrong
boxShadow: `0 10px 30px ${withBrandOpacity("primary", 0.3)}`
```

Use colors in class names:

```tsx
className="text-primary bg-page border-line"
className="bg-brand-gradient text-content"
```

Useful color helpers:
- `brandColors.primary`
- `brandColors.secondary`
- `brandGradients.diagonal`
- `brandGradients.horizontal`
- `themeColors.text`
- `themeColors.textMuted`
- `withBrandOpacity(color, opacity)`
- `withThemeOpacity(color, opacity)`

## Typography

Main typography config:
- `src/app/globals.css`
- `src/styles/typography.ts`

Change the standard sizes and weights in `src/app/globals.css`:

```css
:root {
  --type-size-title: clamp(30px, 3vw, 36px);
  --type-size-body: 16px;
  --font-weight-bold: 700;
  --font-weight-extrabold: 800;
}
```

Use typography in React inline styles:

```tsx
import { fontWeights, typography } from "@/styles/typography";

<h1 style={typography.display}>Hero Title</h1>
<h2 style={typography.title}>Section Title</h2>
<p style={typography.body}>Paragraph text</p>
<span style={{ fontWeight: fontWeights.semibold }}>Label</span>
```

Use typography in class names:

```tsx
className="type-display"
className="type-title"
className="type-body"
className="type-caption"
className="weight-semibold"
```

Available typography tokens:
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

Available weight tokens:
- `regular`
- `medium`
- `semibold`
- `bold`
- `extrabold`
- `black`

## Rule

If you want global consistency:
1. Edit the variables in `src/app/globals.css`
2. Use `@/styles/colors` for color in inline styles
3. Use `@/styles/typography` for text size and font weight in inline styles
4. Use the utility classes when you prefer `className`
