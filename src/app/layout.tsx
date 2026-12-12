import type { Metadata } from "next";
import { Geist, Geist_Mono, Outfit } from "next/font/google";
import { I18nProvider } from "@/i18n/client";
import { getI18n, getTheme } from "@/i18n/server";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Outfit 500 is only for the ATRA wordmark (font-brand).
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"], weight: "500" });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: { default: "Atra", template: "%s · Atra" },
    description: t.meta.description,
  };
}

// Without a saved choice, follow the OS before the first paint (no flash of the wrong theme).
const THEME_SCRIPT = `(function(){try{var d=document.documentElement;if(!d.dataset.theme){d.dataset.theme=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}}catch(e){}})()`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [{ locale }, theme] = await Promise.all([getI18n(), getTheme()]);

  return (
    <html
      lang={locale}
      data-theme={theme ?? undefined}
      // The inline script may add data-theme before React hydrates.
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${outfit.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
