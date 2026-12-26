"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUp, Check, Copy } from "lucide-react";
import { PIPELINE_PROJECTS, STUDIO } from "@/data/apps";
import footstepsData from "@/data/footsteps.json";
import { useSite } from "@/components/SiteProvider";

interface DraggableBadgeProps {
  src: string;
  alt: string;
  initialX: number;
  initialY: number;
  size: number;
}

function DraggableBadge({ src, alt, initialX, initialY, size }: DraggableBadgeProps) {
  const [pos, setPos] = useState({ x: initialX, y: initialY });
  const [dragging, setDragging] = useState(false);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const startX = e.clientX - pos.x;
    const startY = e.clientY - pos.y;

    const onMove = (ev: PointerEvent) => {
      setPos({ x: ev.clientX - startX, y: ev.clientY - startY });
    };
    const onUp = () => {
      setDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      className={`zine-drag-badge ${dragging ? "dragging" : ""}`}
      onPointerDown={onPointerDown}
      style={{
        width: size,
        height: size,
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
      }}
      title="Drag me"
    >
      <img src={src} alt={alt} draggable={false} />
    </div>
  );
}

const FLOATING_BACK = [
  { src: "/cards/01_arxiv.jpg", cls: "fb-1", shape: "disc", path: "drift-ne", dur: "16s", delay: "-3s", spin: "spin-a", spinDur: "11s" },
  { src: "/apps/zoomair/shot-1.png", cls: "fb-2", shape: "tall", path: "drift-nw", dur: "23s", delay: "-11s", spin: "spin-b", spinDur: "15s" },
  { src: "/cards/02_feedx.jpg", cls: "fb-3", shape: "wide", path: "drift-ne-low", dur: "28s", delay: "-6s", spin: "spin-c", spinDur: "19s" },
  { src: "/apps/heureka/shot-1.png", cls: "fb-4", shape: "disc", path: "drift-up-r", dur: "19s", delay: "-14s", spin: "spin-a", spinDur: "13s" },
  { src: "/apps/arxiv/icon.png", cls: "fb-5", shape: "icon", path: "drift-nw", dur: "13s", delay: "-2s", spin: "spin-b", spinDur: "9s" },
  { src: "/cards/08_hypechimp.jpg", cls: "fb-6", shape: "disc", path: "drift-ne", dur: "34s", delay: "-21s", spin: "spin-c", spinDur: "22s" },
  { src: "/apps/heureka/shot-2.png", cls: "fb-7", shape: "tall", path: "drift-up-l", dur: "25s", delay: "-8s", spin: "spin-a", spinDur: "16s" },
  { src: "/apps/noonchit/icon.png", cls: "fb-8", shape: "icon", path: "drift-ne-low", dur: "15s", delay: "-10s", spin: "spin-b", spinDur: "10s" },
  { src: "/cards/11_1440x3440.jpg", cls: "fb-9", shape: "wide", path: "drift-nw", dur: "38s", delay: "-29s", spin: "spin-c", spinDur: "24s" },
];

const FLOATING_FRONT = [
  { src: "/cards/03_zoomair.jpg", cls: "ff-1", shape: "disc", path: "drift-ne", dur: "21s", delay: "-16s", spin: "spin-b", spinDur: "12s" },
  { src: "/apps/heureka/icon.png", cls: "ff-2", shape: "disc", path: "drift-up-r", dur: "14s", delay: "-4s", spin: "spin-a", spinDur: "8.5s" },
  { src: "/cards/04_heureka.jpg", cls: "ff-3", shape: "wide", path: "drift-nw", dur: "29s", delay: "-19s", spin: "spin-c", spinDur: "17s" },
];

const CHRONICLE = [
  {
    year: "2019",
    tag: "ORIGIN",
    titleKo: "HDC Company 설립",
    titleEn: "HDC Company Founded",
    descKo:
      "서울에서 시작된 독립 법인. 호기심과 집요한 디테일로 직접 문제를 푸는 스튜디오의 출발점.",
    descEn:
      "Founded in Seoul — establishing the independent legal and creative foundation behind every product.",
    badge: { src: "/brand/hdc-typeface-ttf-test-render.png", x: 14, y: -12, size: 78 },
  },
  {
    year: "2025",
    tag: "FIRST WAVE",
    titleKo: "Noonchit · Antfolio · HypeChimp · K-Whale",
    titleEn: "Noonchit · Antfolio · HypeChimp · K-Whale",
    descKo:
      "첫 모바일 프로덕션 라인업 출시 및 noonchit.com 런칭. 실전 스토어 배포와 1인 풀스택 제품 사이클을 체득한 시기.",
    descEn:
      "First wave of production mobile apps and noonchit.com — forging the solo full-stack shipping cadence.",
    badge: { src: "/cards/02_feedx.jpg", x: -10, y: 8, size: 84 },
  },
  {
    year: "2026.07",
    tag: "AUTOMATION",
    titleKo: "ArXiv Research Desk & FeedX",
    titleEn: "ArXiv Research Desk & FeedX",
    descKo:
      "6시간마다 AI 논문을 자동 해설하는 무한동력 파이프라인(1,878편+)과 96개 시장 소스를 교차 검증하는 30일 내러티브 메모리 엔진 구축.",
    descEn:
      "Built an unattended 6-hour AI paper archive (1,878+ papers) and a 96-source real-time market terminal with 30-day Narrative Memory.",
    badge: { src: "/apps/arxiv/icon.png", x: 18, y: -8, size: 76 },
  },
  {
    year: "2026.08",
    tag: "SENSORY CRAFT",
    titleKo: "숨줌 (Zoom Air) · 1440×3440 · Trade Sniper",
    titleEn: "Zoom Air · 1440×3440 · Trade Sniper",
    descKo:
      "세로 울트라와이드 디지털 액자부터 리퀴드 글라스·자석 무드 오브·180종 벡터 캐릭터 도감(Air-Dex)까지, 감각과 손맛의 영역으로 확장.",
    descEn:
      "Expanded into tactile sensory software — from vertical 1440×3440 curation to Liquid Glass air quality and 180 collectible Air-Dex moods.",
    badge: { src: "/apps/zoomair/icon.png", x: -8, y: -6, size: 78 },
  },
  {
    year: "2026.12",
    tag: "HEADQUARTERS",
    titleKo: "HDCTypeface · HEUREKA · HDCHQ.COM",
    titleEn: "HDCTypeface · HEUREKA · HDCHQ.COM",
    descKo:
      "자체 수학적 기하 서체(HDCTypeface) 완성, 120Hz 물리 구름 게임 HEUREKA 베타, App Store 3개 앱 동시 정식 출시, 그리고 통합 본진 hdchq.com 개관.",
    descEn:
      "Completed bespoke geometric HDCTypeface, launched HEUREKA 120Hz Idea Sky beta, shipped 3 apps live on the App Store, and opened hdchq.com.",
    badge: { src: "/apps/heureka/icon.png", x: 16, y: 6, size: 80 },
  },
];

export default function StudioChroniclePage() {
  const { lang, toggleLang } = useSite();
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(STUDIO.emailHello);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="zine-root">
      {/* Fixed Minimal Top Bar */}
      <header className="zine-topbar">
        <Link href="/" className="zine-pill-link mono">
          <ArrowLeft size={14} />
          <span>{lang === "ko" ? "3D 오르빗" : "3D ORBIT"}</span>
        </Link>

        <div className="zine-topbar-right">
          <button type="button" className="zine-pill-link mono" onClick={toggleLang}>
            {lang === "ko" ? "KR" : "EN"}
          </button>
          <a href="#chronicle" className="zine-pill-dark mono">
            <span className="zine-blink-dot" />
            <span>{lang === "ko" ? "#00 연혁" : "#00 CHRONICLE"}</span>
          </a>
        </div>
      </header>

      {/* Pure White Kinetic Hero Stage (Option 2 Unlirice-inspired + HDC Typography) */}
      <section className="zine-hero">
        {/* Background CSS 3D Tumbling Artifacts (behind giant wordmark) */}
        <div className="zine-float-layer is-back" aria-hidden="true">
          {FLOATING_BACK.map((item) => (
            <div
              key={item.cls}
              className={`zine-float-track ${item.cls} ${item.path}`}
              style={{
                animationDuration: item.dur,
                animationDelay: item.delay,
              }}
            >
              <img
                src={item.src}
                alt=""
                className={`zine-float-spin shape-${item.shape} ${item.spin}`}
                style={{ animationDuration: item.spinDur }}
              />
            </div>
          ))}
        </div>

        {/* Center-Bottom Architectural Ray Burst + Massive Black HDC Company Typography */}
        <div className="zine-hero-brand">
          <div className="zine-rays" aria-hidden="true">
            <span className="zine-ray r1" />
            <span className="zine-ray r2" />
            <span className="zine-ray r3" />
            <span className="zine-ray r4" />
            <span className="zine-ray r5" />
          </div>

          <p className="zine-hero-kicker mono">
            {lang === "ko"
              ? "스튜디오 연혁 · 2019 — 2026 · SEOUL"
              : "STUDIO CHRONICLE · 2019 — 2026 · SEOUL"}
          </p>

          <img
            src="/brand/wordmark-black.svg"
            alt="HDC Company"
            className="zine-giant-wordmark"
          />
        </div>

        {/* Foreground Overlay Artifacts (sweep right across the wordmark for depth!) */}
        <div className="zine-float-layer is-front" aria-hidden="true">
          {FLOATING_FRONT.map((item) => (
            <div
              key={item.cls}
              className={`zine-float-track ${item.cls} ${item.path}`}
              style={{
                animationDuration: item.dur,
                animationDelay: item.delay,
              }}
            >
              <img
                src={item.src}
                alt=""
                className={`zine-float-spin shape-${item.shape} ${item.spin}`}
                style={{ animationDuration: item.spinDur }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Editorial Manifesto */}
      <section className="zine-section">
        <div className="zine-container zine-manifesto-grid">
          <div className="zine-col-label mono">
            {lang === "ko" ? "스튜디오 소개" : "FROM THE STUDIO"}
          </div>
          <div className="zine-manifesto-body">
            <h2>
              {lang === "ko" ? "독립 소프트웨어 스튜디오" : "Independent Software Studio"}
            </h2>
            <p>
              {lang === "ko"
                ? "HDC Company는 거창한 팀이나 투자 없이, 한 명의 호기심과 집요함으로 시작된 독립 소프트웨어 스튜디오입니다. 최신 AI 논문을 3분 만에 읽고 싶어서, 96개 시장 소스의 진짜 흐름만 보고 싶어서, 매일의 미세먼지 확인을 도감 수집처럼 재밌게 만들고 싶어서, 그리고 프롬프트 대신 구름을 부딪혀 아이디어를 떠올리고 싶어서 직접 만들었습니다."
                : "HDC Company is an independent software studio based in Seoul. Every product — from an automated AI research archive and a 96-source market terminal to a 180-character air quality ritual and a 120Hz sky of colliding idea clouds — is designed and engineered in-house."}
            </p>
            <p className="zine-drag-hint mono">
              {lang === "ko"
                ? "↓ 아래 연혁의 둥근 아티팩트들은 마우스로 자유롭게 드래그해 옮길 수 있습니다."
                : "↓ Tip: drag and rearrange the circular studio artifacts across the chronicle below."}
            </p>
          </div>
        </div>
      </section>

      {/* Live Footsteps / Automated Father Bot Release Log */}
      <section id="footsteps" className="zine-section">
        <div className="zine-container">
          <div
            className="zine-col-label mono"
            style={{ marginBottom: 32, display: "inline-flex", alignItems: "center", gap: 8 }}
          >
            <span className="live-corner-dot is-live" />
            <span>
              {lang === "ko"
                ? "풋스텝 · 실시간 스튜디오 업그레이드 로그 (AUTO-SYNCED)"
                : "FOOTSTEPS · LIVE STUDIO UPGRADE LOG (AUTO-SYNCED)"}
            </span>
          </div>
          <div className="zine-timeline">
            {footstepsData.entries.map((entry) => (
              <div key={entry.id} className="zine-row">
                <div className="zine-row-meta">
                  <div className="zine-row-year hdc-font" style={{ fontSize: 20 }}>
                    {entry.date}
                  </div>
                  <div className="zine-row-tag mono">
                    {entry.type}
                    {entry.auto ? " · AUTO" : ""}
                  </div>
                </div>
                <div className="zine-row-content">
                  <h3>
                    {"appSlug" in entry && entry.appSlug ? (
                      <Link
                        href={`/apps/${entry.appSlug}`}
                        style={{ textDecoration: "underline", textUnderlineOffset: 4 }}
                      >
                        {lang === "ko" ? entry.titleKo : entry.titleEn} ↗
                      </Link>
                    ) : (
                      <span>{lang === "ko" ? entry.titleKo : entry.titleEn}</span>
                    )}
                  </h3>
                  <p>{lang === "ko" ? entry.detailKo : entry.detailEn}</p>
                </div>
                <div className="zine-row-art mono" style={{ fontSize: 11, opacity: 0.45 }}>
                  {entry.auto ? "FATHER BOT" : "STUDIO LOG"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Asymmetric Chronicle Timeline with Draggable Circular Artifacts */}
      <section id="chronicle" className="zine-section">
        <div className="zine-container">
          <div className="zine-col-label mono" style={{ marginBottom: 36 }}>
            {lang === "ko" ? "연혁 · 2019 — 2026" : "CHRONICLE · 2019 — 2026"}
          </div>

          <div className="zine-timeline">
            {CHRONICLE.map((row) => (
              <div key={row.year} className="zine-row">
                <div className="zine-row-meta">
                  <div className="zine-row-year hdc-font">{row.year}</div>
                  <div className="zine-row-tag mono">{row.tag}</div>
                </div>
                <div className="zine-row-content">
                  <h3>{lang === "ko" ? row.titleKo : row.titleEn}</h3>
                  <p>{lang === "ko" ? row.descKo : row.descEn}</p>
                </div>
                <div className="zine-row-art">
                  <DraggableBadge
                    src={row.badge.src}
                    alt={row.titleEn}
                    initialX={row.badge.x}
                    initialY={row.badge.y}
                    size={row.badge.size}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pipeline & Lab (Upcoming / Prototypes) */}
      <section id="pipeline" className="zine-section">
        <div className="zine-container">
          <div className="zine-col-label mono" style={{ marginBottom: 32 }}>
            {lang === "ko" ? "파이프라인 & 랩 · ONBOARDING READY" : "PIPELINE & LAB · ONBOARDING READY"}
          </div>
          <div className="zine-timeline">
            {PIPELINE_PROJECTS.map((proj) => (
              <div key={proj.name} className="zine-row">
                <div className="zine-row-meta">
                  <div className="zine-row-year hdc-font" style={{ fontSize: 22 }}>
                    {proj.year}
                  </div>
                  <div className="zine-row-tag mono">{proj.badge}</div>
                </div>
                <div className="zine-row-content">
                  <h3>
                    {proj.url ? (
                      <a href={proj.url} target="_blank" rel="noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: 4 }}>
                        {proj.name} ↗
                      </a>
                    ) : (
                      proj.name
                    )}
                  </h3>
                  <p>{lang === "ko" ? proj.descriptionKo : proj.descriptionEn}</p>
                </div>
                <div className="zine-row-art mono" style={{ fontSize: 12, opacity: 0.55 }}>
                  {lang === "ko" ? proj.categoryKo : proj.categoryEn}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Typography & Zine Footer */}
      <footer className="zine-footer">
        <div className="zine-container">
          <div className="zine-footer-links mono">
            <button type="button" className="zine-copy-btn" onClick={handleCopyEmail}>
              <span>{STUDIO.emailHello.toUpperCase()}</span>
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
            <Link href="/press">
              {lang === "ko" ? "프레스킷 & 서체 ↗" : "PRESS KIT & TYPEFACE ↗"}
            </Link>
            <Link href="/">
              {lang === "ko" ? "← 3D 오르빗으로" : "← BACK TO 3D ORBIT"}
            </Link>
            <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
              <ArrowUp size={14} /> {lang === "ko" ? "맨 위로" : "TOP"}
            </a>
          </div>

          <div className="zine-footer-wordmark-wrap">
            <img
              src="/brand/wordmark-black.svg"
              alt="HDC Company"
              className="zine-footer-wordmark"
            />
          </div>
        </div>
      </footer>
    </div>
  );
}
