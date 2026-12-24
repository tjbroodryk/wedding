import type { Metadata } from "next";
import { Cormorant, DM_Sans, WindSong } from "next/font/google";
import { content } from "@/content";
import "./globals.css";

const windSong = WindSong({ weight: "500", subsets: ["latin"], variable: "--font-windsong" });
const cormorant = Cormorant({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

export const metadata: Metadata = {
  title: `${content.names.join(" & ")} ${content.tagline}`,
  // Guest details live here, so keep it out of search results.
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${windSong.variable} ${cormorant.variable} ${dmSans.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
