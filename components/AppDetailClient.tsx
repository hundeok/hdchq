"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Mail } from "lucide-react";
import { FLAGSHIP_APPS, STUDIO, type FlagshipApp } from "@/data/apps";
import { ORBITAL_CARDS } from "@/data/cards";
import { PlatformBadges, PlatformIcon } from "./PlatformIcon";
import { useSite } from "./SiteProvider";

export function AppDetailClient({ app }: { app: FlagshipApp }) {
  const { lang } = useSite();
  const others = FLAGSHIP_APPS.filter((a) => a.slug !== app.slug);
  const heroCard = ORBITAL_CARDS.find((c) => c.appSlug === app.slug);

  return (
    <>
      <section className="detail-hero">
        <div className="container">
          <Link href="/" className="back-link mono">
            <ArrowLeft size={14} />
            <span>{lang === "ko" ? "HDC HQ 홈으로" : "Back to HDC HQ"}</span>
          </Link>

          <div className="app-card-top" style={{ marginBottom: 24 }}>
            <div className="app-identity">
              <img src={app.icon} alt={app.nameEn} className="app-icon" />
              <div>
                <h1 className="app-name" style={{ fontSize: "clamp(28px, 4vw, 44px)" }}>
                  {lang === "ko" ? app.nameKo : app.nameEn}
                </h1>
                <p className="app-category">
                  {lang === "ko" ? app.categoryKo : app.categoryEn} · HDC Company
                </p>
              </div>
            </div>
            <span className="app-index hdc-font" style={{ fontSize: 40 }}>
              {app.index}
            </span>
          </div>

          <p className="hero-sub" style={{ marginTop: 12, maxWidth: 740 }}>
            {lang === "ko" ? app.taglineKo : app.taglineEn}
          </p>

          <div className="card-actions" style={{ marginTop: 28 }}>
            {app.platforms.map((p) =>
              p.url ? (
                <a
                  key={p.key}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className={p.key === "ios" ? "btn btn-primary" : "btn btn-secondary"}
                >
                  <PlatformIcon platform={p.key} size={15} />
                  <span>{p.label}</span>
                  <ArrowUpRight size={15} />
                </a>
              ) : (
                <span key={p.key} className="platform-badge mono">
                  <PlatformIcon platform={p.key} size={14} />
                  <span className={`status-dot ${p.status}`} />
                  <span>
                    {p.label} · {lang === "ko" ? p.noteKo : p.noteEn}
                  </span>
                </span>
              )
            )}
            <a href={`mailto:${STUDIO.emailSupport}`} className="btn btn-secondary">
              <Mail size={14} />
              <span>{lang === "ko" ? "지원 문의" : "Support"}</span>
            </a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="press-grid" style={{ alignItems: "start" }}>
            <div className="press-card">
              <div className="section-label mono">OVERVIEW</div>
              <p className="app-summary" style={{ fontSize: 15.5 }}>
                {lang === "ko" ? app.summaryKo : app.summaryEn}
              </p>
              <ul className="app-highlights" style={{ marginTop: 8 }}>
                {(lang === "ko" ? app.highlightsKo : app.highlightsEn).map((h) => (
                  <li key={h}>
                    <span
                      className="app-bullet"
                      style={{ background: app.accent }}
                    />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="app-card-visual"
              style={{
                ["--app-accent-soft" as string]: app.accentSoft,
                minHeight: 380,
              }}
            >
              {app.shots.length === 0 && heroCard ? (
                <img
                  src={heroCard.image}
                  alt={`${app.nameEn} showcase`}
                  className="shot-landscape"
                />
              ) : app.shotAspect === "landscape" ? (
                <img
                  src={app.shots[0]}
                  alt={`${app.nameEn} screenshot`}
                  className="shot-landscape"
                />
              ) : (
                <div className="shot-portrait-group">
                  {app.shots.map((s, idx) => (
                    <img
                      key={s}
                      src={s}
                      alt={`${app.nameEn} screenshot ${idx + 1}`}
                      className={`shot-portrait ${idx > 0 ? "secondary" : ""}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Cross-Promotion */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-label mono">MORE FROM HDC COMPANY</div>
              <h2 className="section-title">
                {lang === "ko" ? "HDC HQ의 다른 앱" : "More apps from HDC HQ"}
              </h2>
            </div>
            <Link href="/press" className="btn btn-secondary">
              <span>{lang === "ko" ? "프레스킷 보기" : "Press Kit"}</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="craft-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
            {others.map((other) => (
              <Link
                key={other.slug}
                href={`/apps/${other.slug}`}
                className="craft-card"
              >
                <div className="app-identity">
                  <img
                    src={other.icon}
                    alt={other.nameEn}
                    className="app-icon"
                    style={{ width: 42, height: 42, borderRadius: 11 }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 16 }}>
                      {lang === "ko" ? other.nameKo : other.nameEn}
                    </div>
                    <div className="craft-app-tag mono" style={{ marginTop: 4, display: "flex", alignItems: "center", gap: 8 }}>
                      <span>{other.index}</span>
                      <PlatformBadges platforms={other.platforms} size={12} variant="dark" compact />
                    </div>
                  </div>
                </div>
                <div className="craft-label">
                  {lang === "ko" ? other.taglineKo : other.taglineEn}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
