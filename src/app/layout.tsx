import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Geist_Mono, Koh_Santepheap, Poppins } from "next/font/google";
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

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

const kohSantepheap = Koh_Santepheap({
  variable: "--font-koh-santepheap",
  subsets: ["khmer"],
  weight: ["300", "400", "700", "900"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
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
  const rootStructuredData = [getOrganizationSchema(), getWebsiteSchema()];

  return (
    <html
      lang={getLocaleHtmlLang(initialLocale)}
      data-theme={initialTheme}
      data-locale={initialLocale}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${poppins.variable} ${kohSantepheap.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col select-none">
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
