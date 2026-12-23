"use client";

import Link from "next/link";
import { STUDIO, FLAGSHIP_APPS } from "@/data/apps";
import { BrandWordmark } from "./SiteHeader";
import { useSite } from "./SiteProvider";

export function SiteFooter() {
  const { lang } = useSite();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-meta">
          <BrandWordmark />
          <p className="footer-copy">
            {lang === "ko"
              ? "HDC Company의 공식 본부(hdchq.com). 호기심 있는 사람들을 위해 독립 소프트웨어를 직접 설계하고 만듭니다."
              : "Official headquarters of HDC Company (hdchq.com). Independent software crafted for the curious."}
          </p>
          <div className="footer-copy mono">
            © {year} {STUDIO.legalName}. All rights reserved.
          </div>
        </div>

        <div className="footer-links">
          <div className="footer-col">
            <div className="footer-col-title mono">Apps</div>
            {FLAGSHIP_APPS.map((app) => (
              <Link key={app.slug} href={`/apps/${app.slug}`}>
                {lang === "ko" ? app.nameKo : app.nameEn}
              </Link>
            ))}
          </div>

          <div className="footer-col">
            <div className="footer-col-title mono">HQ</div>
            <Link href="/press">{lang === "ko" ? "프레스킷 & 서체" : "Press Kit & Typeface"}</Link>
            <a href={STUDIO.githubUrl} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={`mailto:${STUDIO.emailHello}`}>{STUDIO.emailHello}</a>
            <a href={`mailto:${STUDIO.emailSupport}`}>{STUDIO.emailSupport}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
