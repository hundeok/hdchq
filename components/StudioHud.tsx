"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import { PIPELINE_PROJECTS, FLAGSHIP_APPS, STUDIO, type FlagshipApp } from "@/data/apps";
import { ORBITAL_CARDS, type OrbitalCardItem } from "@/data/cards";
import { PlatformBadges } from "./PlatformIcon";
import { ReactiveLogoMark } from "./ReactiveLogoMark";
import { useSite } from "./SiteProvider";

interface StudioHudProps {
  mode: "orbit" | "index";
  onModeChange: (m: "orbit" | "index") => void;
  activeCard: OrbitalCardItem;
  hoveredCard: OrbitalCardItem | null;
  onSelectCard: (card: OrbitalCardItem) => void;
  onSelectApp: (app: FlagshipApp) => void;
}

export function StudioHud({
  mode,
  onModeChange,
  activeCard,
  hoveredCard,
  onSelectCard,
  onSelectApp,
}: StudioHudProps) {
  const { lang, toggleLang } = useSite();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Pre-decode tiny 96px pill icons once so switching active cards has 0ms main-thread hitch
  useEffect(() => {
    ORBITAL_CARDS.forEach((card) => {
      if (!card.icon) return;
      const img = new Image();
      img.decoding = "async";
      img.src = card.icon;
    });
  }, []);

  return (
    <>
      {/* Top HUD */}
      <header className="hud-top">
        <div className="hud-brand" style={{ display: "inline-flex", alignItems: "center", gap: 11 }}>
          <ReactiveLogoMark accent={hoveredCard?.accent ?? null} />
          <img
            src="/brand/wordmark-white.svg"
            alt="HDC Company"
            className="hud-wordmark"
          />
        </div>

        {/* Center orbit • index switcher with vertical slot-roll hover */}
        <div className="view-switch mono" role="tablist" aria-label="Gallery view mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "orbit"}
            className={`view-switch-btn ${mode === "orbit" ? "active" : ""}`}
            onClick={() => onModeChange("orbit")}
          >
            <span className="roll-wrap">
              <span className="roll-text">orbit</span>
              <span className="roll-text clone" aria-hidden="true">orbit</span>
            </span>
          </button>
          <span className="view-dot">•</span>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "index"}
            className={`view-switch-btn ${mode === "index" ? "active" : ""}`}
            onClick={() => onModeChange("index")}
          >
            <span className="roll-wrap">
              <span className="roll-text">index</span>
              <span className="roll-text clone" aria-hidden="true">index</span>
            </span>
          </button>
        </div>

        {/* Top-Right controls — clean separate pills with slot-roll & green dot effect */}
        <div className="hud-right">
          <button
            type="button"
            className="hud-lang-pill mono"
            onClick={toggleLang}
            aria-label="Toggle language"
          >
            <span className="roll-wrap">
              <span className="roll-text">{lang === "ko" ? "KR" : "EN"}</span>
              <span className="roll-text clone" aria-hidden="true">
                {lang === "ko" ? "KR" : "EN"}
              </span>
            </span>
          </button>

          <button
            type="button"
            className="menu-pill"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open studio menu"
          >
            <span className="roll-wrap">
              <span className="roll-text">menu</span>
              <span className="roll-text clone" aria-hidden="true">menu</span>
            </span>
            <span className="hud-menu-dot" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Bottom HUD */}
      <div className="hud-bottom">
        <div className="hud-telemetry mono">
          <span className="hdc-font" style={{ fontSize: 15, color: "#fff" }}>
            {activeCard.index}
          </span>
          <span style={{ opacity: 0.4 }}>/</span>
          <span className="hdc-font" style={{ fontSize: 15, opacity: 0.5 }}>
            {String(ORBITAL_CARDS.length).padStart(2, "0")}
          </span>
          <span className="hud-sep">·</span>
          <span>
            {mode === "orbit"
              ? lang === "ko"
                ? "스크롤 · 드래그로 탐색"
                : "SCROLL OR DRAG TO ORBIT"
              : "HDC COMPANY · HDCHQ.COM"}
          </span>
        </div>

        {/* Floating Active Project Pill — desktop: hidden until card hovered (pacomepertant style); mobile: visible */}
        {mode === "orbit" && (() => {
          const pillCard = hoveredCard ?? activeCard;
          return (
            <button
              type="button"
              className={`active-pill ${hoveredCard ? "is-revealed" : "is-idle"}`}
              onClick={() => onSelectCard(pillCard)}
            >
              {pillCard.icon ? (
                <img src={pillCard.icon} alt="" className="active-pill-icon" />
              ) : (
                <span className="active-pill-dot" style={{ background: pillCard.accent }} />
              )}
              <span className="active-pill-title">
                {lang === "ko" ? pillCard.titleKo : pillCard.titleEn}
              </span>
              <span className="active-pill-cta mono" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span
                  className={`live-corner-dot ${
                    pillCard.status === "live" ? "is-live" : "is-beta"
                  }`}
                />
                <span>→</span>
              </span>
            </button>
          );
        })()}

        <div className="hud-bottom-right mono">
          <Link href="/studio" className="hud-press-link">
            {lang === "ko" ? "연혁 ↗" : "chronicle ↗"}
          </Link>
          <span style={{ opacity: 0.3, margin: "0 10px" }}>·</span>
          <Link href="/press" className="hud-press-link">
            {lang === "ko" ? "프레스킷 ↗" : "press kit ↗"}
          </Link>
        </div>
      </div>

      {/* Spring White Full-Height Drawer */}
      <div
        className={`drawer-backdrop ${drawerOpen ? "open" : ""}`}
        onClick={() => setDrawerOpen(false)}
      >
        <aside
          className={`white-drawer ${drawerOpen ? "open" : ""}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="drawer-top">
            <img
              src="/brand/wordmark-black.svg"
              alt="HDC Company"
              className="drawer-logo"
            />
            <button
              type="button"
              className="drawer-close"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          </div>

          <div className="drawer-section-label mono">
            {lang === "ko" ? "플래그십 앱" : "FLAGSHIP APPS"}
          </div>
          <nav className="drawer-apps">
            {FLAGSHIP_APPS.map((app) => (
              <button
                key={app.slug}
                type="button"
                className="drawer-app-link"
                onClick={() => {
                  setDrawerOpen(false);
                  onSelectApp(app);
                }}
              >
                <span className="hdc-font drawer-num">{app.index}</span>
                <span style={{ flex: 1, textAlign: "left" }}>
                  {lang === "ko" ? app.nameKo : app.nameEn}
                </span>
                <PlatformBadges platforms={app.platforms} size={12} variant="light" compact />
              </button>
            ))}
          </nav>

          <div className="drawer-divider" />

          <div className="drawer-sublinks">
            <Link href="/studio" onClick={() => setDrawerOpen(false)}>
              {lang === "ko" ? "스튜디오 연혁 (Chronicle 2019–2026)" : "Studio Chronicle (2019–2026)"}
              <ArrowUpRight size={15} />
            </Link>
            <Link href="/press" onClick={() => setDrawerOpen(false)}>
              {lang === "ko" ? "프레스킷 & HDC Typeface" : "Press Kit & Typeface"}
              <ArrowUpRight size={15} />
            </Link>
            {PIPELINE_PROJECTS.map((item) =>
              item.url ? (
                <a key={item.name} href={item.url} target="_blank" rel="noreferrer">
                  <span>
                    {item.name} <em className="mono">({item.badge})</em>
                  </span>
                  <ArrowUpRight size={15} />
                </a>
              ) : (
                <Link key={item.name} href="/studio#pipeline" onClick={() => setDrawerOpen(false)}>
                  <span>
                    {item.name} <em className="mono">({item.badge})</em>
                  </span>
                  <ArrowUpRight size={15} />
                </Link>
              )
            )}
          </div>

          <div className="drawer-footer mono">
            <a href={`mailto:${STUDIO.emailHello}`}>{STUDIO.emailHello}</a>
            <div className="drawer-footer-row">
              <a href={STUDIO.githubUrl} target="_blank" rel="noreferrer">
                GitHub ↗
              </a>
              <span>© {new Date().getFullYear()} {STUDIO.legalName}</span>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
