import type { Metadata } from "next";
import { cookies } from "next/headers";
import {
  Geist_Mono,
  Koh_Santepheap,
  Poppins,
} from "next/font/google";
import Script from "next/script";
import { AppProviders } from "@/components/providers";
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

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-poppins-next",
  display: "swap",
});

const kohSantepheap = Koh_Santepheap({
  subsets: ["khmer"],
  weight: ["300", "400", "700", "900"],
  variable: "--font-koh-santepheap-next",
  display: "swap",
  preload: false,
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono-next",
  display: "swap",
  preload: false,
});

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
      className={`${poppins.variable} ${kohSantepheap.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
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
        <AppProviders
          initialLocale={initialLocale}
          initialTheme={initialTheme}
        >
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
