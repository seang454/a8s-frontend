import type { Metadata } from "next";
import {
  Geist_Mono,
  Inter,
  JetBrains_Mono,
  Koh_Santepheap,
} from "next/font/google";
import { cookies } from "next/headers";
import { AppProviders } from "@/components/providers";
import { AmbientEdgeGlow, GridScanBackground, ThemeScript } from "@/components/theme";
import { NavigationProgress } from "@/components/ui/NavigationProgress";
import {
  getBaseMetadata,
  getOrganizationSchema,
  getSoftwareApplicationSchema,
  getWebsiteSchema,
} from "@/lib/seo";
import {
  getLocaleHtmlLang,
  isAppLocale,
  isThemeMode,
  LOCALE_COOKIE_KEY,
  THEME_COOKIE_KEY,
} from "@/lib/appPreferences";
import "@/styles/patternfly-log-viewer.css";
import "@/styles/guide-mascot.css";
import "@/styles/globals.css";
import { cn } from "@/lib/utils";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter-next",
});

const kohSantepheap = Koh_Santepheap({
  subsets: ["khmer"],
  display: "swap",
  variable: "--font-koh-santepheap-next",
  weight: ["400", "700", "900"],
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-mono-next",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});


export const metadata: Metadata = {
  ...getBaseMetadata(),
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE_KEY)?.value;
  const themeCookie = cookieStore.get(THEME_COOKIE_KEY)?.value;
  const initialLocale = isAppLocale(localeCookie) ? localeCookie : "EN";
  const initialTheme = isThemeMode(themeCookie) ? themeCookie : "light";
  const rootStructuredData = [
    getOrganizationSchema(),
    getWebsiteSchema(),
    getSoftwareApplicationSchema(),
  ];

  return (
    <html
      lang={getLocaleHtmlLang(initialLocale)}
      data-theme={initialTheme}
      data-locale={initialLocale}
      suppressHydrationWarning
      className={cn("h-full", "antialiased", inter.variable, kohSantepheap.variable, geistMono.variable, jetbrainsMono.variable, "font-sans")}
    >
      <head>
        <ThemeScript />
      </head>
      <body suppressHydrationWarning className="min-h-full flex flex-col relative">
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
          <NavigationProgress />
          <AmbientEdgeGlow />
          <GridScanBackground />
          <div className="relative z-10 flex min-h-full flex-1 flex-col">
            {children}
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
