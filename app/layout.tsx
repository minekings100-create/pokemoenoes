import type { Metadata } from "next";
import { Orbitron } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const orbitron = Orbitron({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  title: "Pokemoenoes — Binnenkort verkrijgbaar",
  description:
    "De Nederlandse thuisbasis voor Pokémon TCG. Sealed boosters en losse kaarten — raw én graded.",
  openGraph: {
    type: "website",
    locale: "nl_NL",
    url: "/",
    siteName: "Pokemoenoes",
    title: "Pokemoenoes — Binnenkort verkrijgbaar",
    description:
      "De Nederlandse thuisbasis voor Pokémon TCG. Sealed boosters en losse kaarten — raw én graded.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pokemoenoes — Binnenkort verkrijgbaar",
    description:
      "De Nederlandse thuisbasis voor Pokémon TCG. Sealed boosters en losse kaarten — raw én graded.",
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="nl" className={orbitron.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={false}
        >
          {children}
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
