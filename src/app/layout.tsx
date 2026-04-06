import type { Metadata } from "next";
import { cookies } from "next/headers";
import Script from "next/script";
import { LocaleProvider } from "@/components/providers";
import { ThemeProvider } from "@/components/theme";
import {
  getBaseMetadata,
  getOrganizationSchema,
  getWebsiteSchema,
} from "@/lib/seo";
import {
  getLocaleHtmlLang,
  isAppLocale,
  isThemeMode,
  LOCALE_COOKIE_KEY,
  THEME_COOKIE_KEY,
} from "@/lib/appPreferences";
import "./globals.css";



export const metadata: Metadata = {
  ...getBaseMetadata(),
};

const fontStylesheetHref =
  "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&family=Koh+Santepheap:wght@300;400;700;900&family=Geist+Mono:wght@100..900&display=swap";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE_KEY)?.value;
  const themeCookie = cookieStore.get(THEME_COOKIE_KEY)?.value;
  const initialLocale = isAppLocale(localeCookie) ? localeCookie : "EN";
  const initialTheme = isThemeMode(themeCookie) ? themeCookie : "dark";
  const rootStructuredData = [getOrganizationSchema(), getWebsiteSchema()];
  const googleAnalyticsId =
    process.env.NEXT_PUBLIC_GA_ID?.trim()
    || process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID?.trim();

  return (
    <html
      lang={getLocaleHtmlLang(initialLocale)}
      data-theme={initialTheme}
      data-locale={initialLocale}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={fontStylesheetHref} />
      </head>
      <body suppressHydrationWarning className="min-h-full flex flex-col select-none">
        {googleAnalyticsId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
              strategy="lazyOnload"
            />
            <Script id="google-analytics" strategy="lazyOnload">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${googleAnalyticsId}');
              `}
            </Script>
          </>
        ) : null}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(rootStructuredData),
          }}
        />
        <LocaleProvider initialLocale={initialLocale}>
          <ThemeProvider initialTheme={initialTheme}>{children}</ThemeProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
