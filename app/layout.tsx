import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { SiteProvider } from "@/components/SiteProvider";
import { AppShell } from "@/components/AppShell";
import { STUDIO } from "@/data/apps";

export const metadata: Metadata = {
  metadataBase: new URL(STUDIO.hqUrl),
  title: {
    default: "HDC Company — hdchq.com",
    template: "%s · HDC Company",
  },
  description:
    "Independent software studio by HDC Company (hdchq.com). Makers of ArXiv Research Desk, FeedX, Zoom Air, and HEUREKA: Idea Sky.",
  openGraph: {
    type: "website",
    url: STUDIO.hqUrl,
    siteName: "HDC Company",
    title: "HDC Company — hdchq.com",
    description:
      "Independent software studio by HDC Company. ArXiv Research Desk, FeedX, Zoom Air, and HEUREKA: Idea Sky.",
  },
  twitter: {
    card: "summary_large_image",
    title: "HDC Company — hdchq.com",
    description:
      "Independent software studio by HDC Company. ArXiv Research Desk, FeedX, Zoom Air, and HEUREKA: Idea Sky.",
  },
  verification: {
    google: "wacBdU_xPqz1R8oHWG_GkvPaX_2V2nn3cWssI5II8O0",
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
          <AppShell>{children}</AppShell>
        </SiteProvider>
        <Analytics />
      </body>
    </html>
  );
}
