import type { Metadata, Viewport } from "next";
import {
  Space_Grotesk,
  JetBrains_Mono,
  Noto_Sans_Devanagari,
} from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-space-grotesk",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains-mono",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["700", "800"],
  variable: "--font-noto-devanagari",
});

export const metadata: Metadata = {
  title: "VaatCheck (वाटCHECK) • Pune Street Co-Pilot",
  description:
    "Decode Marathi PMPML bus boards, Pune Metro exits, and auto tariffs into instant BOARD / SKIP / TAKE EXIT decisions.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#141517",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} ${notoSansDevanagari.variable}`}
    >
      <body className="min-h-screen bg-[#141517] font-sans text-[#F7F7F5] antialiased selection:bg-[#F7C948] selection:text-[#141517]">
        {children}
      </body>
    </html>
  );
}
