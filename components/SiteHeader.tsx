"use client";

import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { useSite } from "./SiteProvider";

export function BrandWordmark({ className = "brand-wordmark" }: { className?: string }) {
  const { theme } = useSite();
  const src =
    theme === "light"
      ? "/brand/wordmark-black.svg"
      : "/brand/wordmark-white.svg";
  return <img src={src} alt="HDC Company" className={className} />;
}

export function SiteHeader() {
  const { lang, toggleLang, theme, toggleTheme } = useSite();

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand-link" aria-label="HDC Company Home">
          <BrandWordmark />
          <span className="brand-hq-tag mono">HQ</span>
        </Link>

        <nav className="header-nav" aria-label="Primary">
          <Link href="/#apps">{lang === "ko" ? "앱 라인업" : "Apps"}</Link>
          <Link href="/#craft">{lang === "ko" ? "스튜디오" : "Studio"}</Link>
          <Link href="/#archive">{lang === "ko" ? "아카이브" : "Archive"}</Link>
          <Link href="/press">{lang === "ko" ? "프레스킷" : "Press Kit"}</Link>
          <a href="mailto:hello@hdchq.com">{lang === "ko" ? "문의" : "Contact"}</a>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-pill mono"
            onClick={toggleLang}
            aria-label="Toggle language"
          >
            <span style={{ opacity: lang === "ko" ? 1 : 0.4 }}>KR</span>
            <span style={{ opacity: 0.3 }}>/</span>
            <span style={{ opacity: lang === "en" ? 1 : 0.4 }}>EN</span>
          </button>
          <button
            type="button"
            className="icon-pill"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
          >
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </div>
    </header>
  );
}
