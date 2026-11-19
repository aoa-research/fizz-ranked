import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Level Runtime · FizzRanked",
  description: "FizzRanked level runtime host (placeholder).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
