import type { Metadata } from "next";
import { StudioHeader } from "@/components/StudioHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "FizzRanked Studio",
  description: "Studio initialization surface (placeholder)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <StudioHeader />
        {children}
      </body>
    </html>
  );
}
