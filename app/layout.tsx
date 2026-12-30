import type { Metadata } from "next";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { SiteProvider } from "@/components/SiteProvider";
import { AppShell } from "@/components/AppShell";
import { STUDIO } from "@/data/apps";

const GA_MEASUREMENT_ID = "G-5RN1G8H9KF";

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
    google: [
      "wacBdU_xPqz1R8oHWG_GkvPaX_2V2nn3cWssI5II8O0",
      "qStpfEQcR3ZXrYw1xVtfGpFkrIgnkYsXhT9Sc5tLWUk",
      "E6u_2-hS-PQEAhK_849lWHl9ZpwRzQf5qbwItfwgB3I",
    ],
    other: {
      "naver-site-verification": "da637395496cbd6c3fcfec1a45cc20ffc3716bdb",
    },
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
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`}
        </Script>
      </body>
    </html>
  );
}
