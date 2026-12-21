import type { Metadata } from "next";
import { Geist, Newsreader } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const newsreader = Newsreader({ subsets: ["latin"], axes: ["opsz"], variable: "--font-newsreader" });

export const metadata: Metadata = {
  title: "Kaagaz",
  description:
    "Paper registers in, programme dashboard out. Every mark is read twice and checked against the totals written on the page.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${newsreader.variable}`}>
      <body>
        <a href="#main" className="skip">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
