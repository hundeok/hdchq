import type { Metadata } from "next";
import "./globals.css";
import { SiteProvider } from "@/components/SiteProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { STUDIO } from "@/data/apps";

export const metadata: Metadata = {
  metadataBase: new URL(STUDIO.hqUrl),
  title: {
    default: "HDC Company — Crafted for the curious.",
    template: "%s · HDC Company",
  },
  description:
    "Independent software studio by HDC Company (hdchq.com). Makers of ArXiv Research Desk, FeedX, Zoom Air, and HEUREKA: Idea Sky.",
  openGraph: {
    type: "website",
    url: STUDIO.hqUrl,
    siteName: "HDC Company",
    title: "HDC Company — Crafted for the curious.",
    description:
      "Independent software studio by HDC Company. ArXiv Research Desk, FeedX, Zoom Air, and HEUREKA: Idea Sky.",
  },
  twitter: {
    card: "summary_large_image",
    title: "HDC Company — Crafted for the curious.",
    description:
      "Independent software studio by HDC Company. ArXiv Research Desk, FeedX, Zoom Air, and HEUREKA: Idea Sky.",
  },
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: STUDIO.legalName,
  url: STUDIO.hqUrl,
  email: STUDIO.emailHello,
  sameAs: [STUDIO.githubUrl],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" data-theme="dark" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
      </head>
      <body>
        <SiteProvider>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
        </SiteProvider>
      </body>
    </html>
  );
}
