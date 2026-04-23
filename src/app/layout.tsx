import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { NavBar } from "@/components/NavBar";

export const metadata: Metadata = {
  title: "LyricMate — friends through the lines you love",
  description:
    "A tiny social app that suggests friends based on the lyric lines you both love.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-black text-white font-sans">
        <Providers>
          <NavBar />
          <main className="mx-auto max-w-xl px-4 pt-4 pb-28">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
