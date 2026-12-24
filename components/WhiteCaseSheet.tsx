"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail, X } from "lucide-react";
import { FLAGSHIP_APPS, STUDIO, type FlagshipApp } from "@/data/apps";
import { ORBITAL_CARDS } from "@/data/cards";
import { PlatformIcon } from "./PlatformIcon";
import { useSite } from "./SiteProvider";

interface WhiteCaseSheetProps {
  app: FlagshipApp | null;
  onClose: () => void;
  onSelectApp: (app: FlagshipApp) => void;
}

export function WhiteCaseSheet({
  app,
  onClose,
  onSelectApp,
}: WhiteCaseSheetProps) {
  const { lang } = useSite();

  useEffect(() => {
    if (!app) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [app, onClose]);

  if (!app) return null;

  const currentIdx = FLAGSHIP_APPS.findIndex((a) => a.slug === app.slug);
  const nextApp = FLAGSHIP_APPS[(currentIdx + 1) % FLAGSHIP_APPS.length];
  const heroCard = ORBITAL_CARDS.find((c) => c.appSlug === app.slug);

  return (
    <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="white-sheet" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="sheet-close"
          onClick={onClose}
          aria-label="Close panel"
        >
          <X size={20} />
        </button>

        {/* Top Poster Hero */}
        {heroCard && (
          <div className="sheet-poster-wrap">
            <img src={heroCard.image} alt={app.nameEn} className="sheet-poster" />
          </div>
        )}

        {/* Info Header */}
        <div className="sheet-body">
          <div className="sheet-header-grid">
            <div>
              <div className="sheet-eyebrow mono">
                <span className="hdc-font" style={{ fontSize: 18 }}>
                  {app.index}
                </span>
                <span>·</span>
                <span>{lang === "ko" ? app.categoryKo : app.categoryEn}</span>
              </div>
              <div className="sheet-title-row">
                <img src={app.icon} alt={app.nameEn} className="sheet-app-icon" />
                <h2 className="sheet-title">
                  {lang === "ko" ? app.nameKo : app.nameEn}
                </h2>
              </div>
            </div>

            <div>
              <p className="sheet-tagline">
                {lang === "ko" ? app.taglineKo : app.taglineEn}
              </p>
              <p className="sheet-summary">
                {lang === "ko" ? app.summaryKo : app.summaryEn}
              </p>
            </div>
          </div>

          {/* Platform CTA Row */}
          <div className="sheet-cta-row">
            {app.platforms.map((p) =>
              p.url ? (
                <a
                  key={p.key}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className={
                    p.key === "ios" ? "sheet-btn sheet-btn-dark" : "sheet-btn sheet-btn-light"
                  }
                >
                  <PlatformIcon platform={p.key} size={15} />
                  <span>{p.label}</span>
                  <ArrowUpRight size={15} />
                </a>
              ) : (
                <span key={p.key} className="sheet-status-pill mono">
                  <PlatformIcon platform={p.key} size={14} />
                  <span className={`status-dot ${p.status}`} />
                  <span>
                    {p.label} · {lang === "ko" ? p.noteKo : p.noteEn}
                  </span>
                </span>
              )
            )}
            <Link href={`/apps/${app.slug}`} className="sheet-btn sheet-btn-light">
              <span>{lang === "ko" ? "고유 URL 열기" : "Permalink"}</span>
              <ArrowRight size={14} />
            </Link>
            <a href={`mailto:${STUDIO.emailSupport}`} className="sheet-btn sheet-btn-light">
              <Mail size={14} />
              <span>{lang === "ko" ? "지원" : "Support"}</span>
            </a>
          </div>

          {/* Highlights */}
          <div className="sheet-highlights-grid">
            {(lang === "ko" ? app.highlightsKo : app.highlightsEn).map((h, i) => (
              <div key={h} className="sheet-highlight-item">
                <span className="hdc-font sheet-hi-num">0{i + 1}</span>
                <span>{h}</span>
              </div>
            ))}
          </div>

          {/* Real Screenshots Grid */}
          {app.shots.length > 0 && (
            <div
              className={`sheet-shots-grid ${
                app.shotAspect === "landscape" ? "is-landscape" : "is-portrait"
              }`}
            >
              {app.shots.map((s, idx) => (
                <div key={s} className="sheet-shot-frame">
                  <img src={s} alt={`${app.nameEn} screen ${idx + 1}`} />
                </div>
              ))}
            </div>
          )}

          {/* Next App Footer */}
          <div className="sheet-next">
            <button type="button" className="sheet-back-home mono" onClick={onClose}>
              ← {lang === "ko" ? "3D 오르빗으로 돌아가기" : "back to orbit"}
            </button>
            <button
              type="button"
              className="sheet-next-btn"
              onClick={() => onSelectApp(nextApp)}
            >
              <span className="mono sheet-next-label">
                {lang === "ko" ? "다음 앱" : "NEXT APP"}
              </span>
              <span className="sheet-next-name">
                {lang === "ko" ? nextApp.nameKo : nextApp.nameEn} →
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
