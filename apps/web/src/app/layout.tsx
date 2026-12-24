import type { Metadata } from "next";
import { DM_Sans, Shrikhand } from "next/font/google";
import { content } from "@/content";
import "./globals.css";

const shrikhand = Shrikhand({ weight: "400", subsets: ["latin"], variable: "--font-shrikhand" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

export const metadata: Metadata = {
  title: `${content.names.join(" & ")} ${content.tagline}`,
  // Guest details live here, so keep it out of search results.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${shrikhand.variable} ${dmSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
