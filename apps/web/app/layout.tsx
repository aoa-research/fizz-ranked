import type { Metadata, Viewport } from "next";
import { BRAND } from "@/lib/brand";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#07090d",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  title: {
    default: "FizzRanked",
    template: "%s · FizzRanked",
  },
  description: "Ranked rhythm runs from creator charts. Request early access.",
  applicationName: "FizzRanked",
  metadataBase: new URL(BRAND.site),
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "FizzRanked",
    description: "Ranked rhythm runs from creator charts. Request early access.",
    url: BRAND.site,
    siteName: "FizzRanked",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FizzRanked",
    description: "Ranked rhythm runs from creator charts. Request early access.",
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "FizzRanked",
  url: BRAND.site,
  email: BRAND.email,
  sameAs: [BRAND.socials.tiktok, BRAND.socials.instagram, BRAND.socials.youtube],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}