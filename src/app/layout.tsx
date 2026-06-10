import type { Metadata } from "next";
import {
  Geist_Mono,
  JetBrains_Mono,
  Koh_Santepheap,
  Poppins, Geist } from "next/font/google";
import { cookies } from "next/headers";
import { AppProviders } from "@/components/providers";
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

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const poppins = Poppins({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-poppins-next",
  weight: ["400", "500", "600", "700", "800", "900"],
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
  const initialTheme = isThemeMode(themeCookie) ? themeCookie : "dark";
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
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={cn("h-full", "antialiased", poppins.variable, kohSantepheap.variable, geistMono.variable, jetbrainsMono.variable, "font-sans", geist.variable)}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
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
