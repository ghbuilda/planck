import type { Metadata } from "next";
import { JetBrains_Mono, Mona_Sans, Schibsted_Grotesk } from "next/font/google";
import { Providers } from "@/components/wallet/Providers";
import { THEME_BOOTSTRAP } from "@/lib/theme";
import "./globals.css";

const schibsted = Schibsted_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const mona = Mona_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Planck — Prove the profit. Keep the book closed.",
  description:
    "Planck is a verifiable realized-PnL vault. Trades settle through confidential NEAR Intents, and anyone can check the realized result without seeing live positions.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning className={`${schibsted.variable} ${mona.variable} ${jetbrains.variable} h-full antialiased`}>
      <head>
        <meta name="theme-color" content="#FAFAF9" />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <meta property="og:title" content="Planck" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
