import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "FizzRanked",
    template: "%s · FizzRanked",
  },
  description: "Play rhythm challenges from private invites.",
  applicationName: "FizzRanked",
  metadataBase: new URL(BRAND.site),
  openGraph: {
    title: "FizzRanked",
    description: "Play rhythm challenges from private invites.",
    url: BRAND.site,
    siteName: "FizzRanked",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FizzRanked",
    description: "Play rhythm challenges from private invites.",
  },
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
