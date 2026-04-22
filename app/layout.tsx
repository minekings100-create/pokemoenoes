import type { Metadata } from "next";
import { Orbitron } from "next/font/google";
import "./globals.css";

const orbitron = Orbitron({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-orbitron",
  weight: ["400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "Pokemoenoes — Binnenkort verkrijgbaar",
  description:
    "De Nederlandse plek voor sealed boosters en losse kaarten — raw én graded. Binnenkort verkrijgbaar.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="nl"
      className={orbitron.variable}
      suppressHydrationWarning
    >
      <body className={orbitron.className}>{children}</body>
    </html>
  );
}
