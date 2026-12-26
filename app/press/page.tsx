"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, Copy, Download, Mail } from "lucide-react";
import { FLAGSHIP_APPS, STUDIO } from "@/data/apps";
import { useSite } from "@/components/SiteProvider";

type PillarKey = "sans" | "mono" | "stencil" | "inline";

const PILLAR_TABS: {
  key: PillarKey;
  label: string;
  sample: string;
  fontFamily: string;
  hasSlant?: boolean;
  ligatures?: boolean;
}[] = [
  {
    key: "sans",
    label: "1+2 · Sans + 한글",
    sample: "hdc company 서울 · 기하학 타이포그래피 2026",
    fontFamily: '"HDCTypeface", "HDCHangulDisplay", sans-serif',
    hasSlant: true,
  },
  {
    key: "mono",
    label: "3 · HDC Mono (합자)",
    sample: "const fn = (x) => x >= 0 && x !== 100; // -> |> :: <>",
    fontFamily: '"HDCMono", ui-monospace, monospace',
    ligatures: true,
  },
  {
    key: "stencil",
    label: "4A · HDC Stencil",
    sample: "hdc company · seoul 2026 ₩50,000",
    fontFamily: '"HDCStencil", sans-serif',
  },
  {
    key: "inline",
    label: "4B · HDC Inline",
    sample: "hdc company · seoul 2026 0123456789",
    fontFamily: '"HDCInline", sans-serif',
  },
];

const WEIGHT_PRESETS = [
  { weight: 300, label: "300" },
  { weight: 400, label: "400" },
  { weight: 500, label: "500" },
  { weight: 600, label: "600" },
  { weight: 700, label: "700" },
] as const;

const CDN_SNIPPET = `<link rel="stylesheet" href="https://hdchq.com/brand/hdc-typeface.css" />`;
const TYPEFACE_REPO = "https://github.com/hundeok/hdc-typeface";

type BrandAsset = {
  name: string;
  file: string;
  previewBg: string;
  isFont?: boolean;
  fontFamily?: string;
  fontWeight?: number;
  fontSlant?: number;
  previewText?: string;
};

const BRAND_ASSETS: BrandAsset[] = [
  {
    name: "Logo — White (Transparent SVG)",
    file: "/brand/hdc-company-logo-transparent-white-outlined.svg",
    previewBg: "#07080a",
  },
  {
    name: "Logo — Black (Transparent SVG)",
    file: "/brand/hdc-company-logo-transparent-black-outlined.svg",
    previewBg: "#f6f6f3",
  },
  {
    name: "Pillar 1 · HDCTypeface Variable (TTF · wght+slnt)",
    file: "/brand/fonts/HDCTypeface-Variable.ttf",
    previewBg: "#07080a",
    isFont: true,
    fontFamily: '"HDCTypeface", sans-serif',
    fontWeight: 500,
    fontSlant: -6,
    previewText: "hdc company 0123",
  },
  {
    name: "Pillar 2 · HDCHangulDisplay Regular (TTF · 2,350자)",
    file: "/brand/fonts/HDCHangulDisplay-Regular.ttf",
    previewBg: "#07080a",
    isFont: true,
    fontFamily: '"HDCHangulDisplay", sans-serif',
    fontWeight: 400,
    previewText: "서울 기하학 서체 2026",
  },
  {
    name: "Pillar 3 · HDCMono Variable (TTF · 24 Ligatures)",
    file: "/brand/fonts/HDCMono-Variable.ttf",
    previewBg: "#07080a",
    isFont: true,
    fontFamily: '"HDCMono", monospace',
    fontWeight: 400,
    previewText: "x => x !== 0 |> ok",
  },
  {
    name: "Pillar 4A · HDCStencil Bold (TTF · Laser-Cut)",
    file: "/brand/fonts/HDCStencil-Bold.ttf",
    previewBg: "#07080a",
    isFont: true,
    fontFamily: '"HDCStencil", sans-serif',
    fontWeight: 700,
    previewText: "hdc seoul 2026",
  },
  {
    name: "Pillar 4B · HDCInline Regular (TTF · Double-Line)",
    file: "/brand/fonts/HDCInline-Regular.ttf",
    previewBg: "#07080a",
    isFont: true,
    fontFamily: '"HDCInline", sans-serif',
    fontWeight: 400,
    previewText: "hdc seoul 2026",
  },
  {
    name: "Pillar 5 · HDCIcons Regular (TTF · 108 Icons)",
    file: "/brand/fonts/HDCIcons-Regular.ttf",
    previewBg: "#07080a",
    isFont: true,
    fontFamily: '"HDCIcons"',
    fontWeight: 400,
    previewText: "\uE000 \uE010 \uE018 \uE024 \uE030 \uE040 \uE050",
  },
  {
    name: "Specimen · HDC Hangul Display (PNG)",
    file: "/brand/hdc-hangul-verification.png",
    previewBg: "#07080a",
  },
  {
    name: "Specimen · HDC Mono & 24 Ligatures (PNG)",
    file: "/brand/hdc-mono-verification.png",
    previewBg: "#07080a",
  },
  {
    name: "Specimen · HDC Stencil & Inline (PNG)",
    file: "/brand/hdc-stencil-inline-verification.png",
    previewBg: "#07080a",
  },
  {
    name: "Specimen · HDC Icons 108 Set (PNG)",
    file: "/brand/hdc-icons-verification.png",
    previewBg: "#07080a",
  },
];

export default function PressKitPage() {
  const { lang } = useSite();
  const [pillar, setPillar] = useState<PillarKey>("sans");
  const [sample, setSample] = useState(PILLAR_TABS[0].sample);
  const [weight, setWeight] = useState<number>(400);
  const [slant, setSlant] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeTab = PILLAR_TABS.find((t) => t.key === pillar) ?? PILLAR_TABS[0];

  const selectPillar = (next: PillarKey) => {
    setPillar(next);
    const found = PILLAR_TABS.find((t) => t.key === next);
    if (found) setSample(found.sample);
    if (next !== "sans") setSlant(0);
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  const snappedWeight =
    pillar === "stencil" || pillar === "inline"
      ? weight >= 550
        ? 700
        : 400
      : weight >= 600
      ? 700
      : weight <= 340
      ? 300
      : 400;

  const studioBio =
    lang === "ko"
      ? "HDC Company(hdchq.com)는 AI 연구 아카이브(ArXiv Research Desk), 실시간 마켓 시그널(FeedX), 공기질·캐릭터 도감(숨줌), 120Hz 아이디어 게임(HEUREKA) 등 12개 독립 소프트웨어와 5기둥 오픈소스 서체 시스템(HDC Type System)을 직접 설계·제작하는 서울 기반 스튜디오입니다."
      : "HDC Company (hdchq.com) is an independent software studio in Seoul building 12 original products and the 5-pillar open-source HDC Type System (Sans Variable, Hangul Display, Mono, Stencil/Inline, and 108 Icons).";

  return (
    <>
      <section className="detail-hero">
        <div className="container">
          <Link href="/" className="back-link mono">
            <ArrowLeft size={14} />
            <span>{lang === "ko" ? "HDC HQ 홈으로" : "Back to HDC HQ"}</span>
          </Link>
          <div className="section-label mono">PRESS KIT &amp; HDC TYPE SYSTEM v1.0 COMPLETE</div>
          <h1 className="hero-title" style={{ fontSize: "clamp(34px, 5vw, 56px)" }}>
            {lang === "ko" ? "프레스킷 & 브랜드 자산" : "Press Kit & Brand Assets"}
          </h1>
          <p className="hero-sub">
            {lang === "ko"
              ? "기사·리뷰·유튜브·뉴스레터 소개에 바로 사용하실 수 있는 HDC Company 공식 로고, 5기둥 오픈소스 타이포그래피 풀세트(영문 2축 가변 · 한글 2,350자 · 코딩 Mono · Stencil/Inline · 108 아이콘), 앱별 소개 문구입니다."
              : "Official HDC Company logos, complete 5-pillar open-source HDC Type System (2-axis Variable Sans, 2,350 Hangul, Coding Mono, Stencil/Inline, 108 Icons), and ready-to-use copy."}
          </p>
          <div className="card-actions" style={{ marginTop: 24 }}>
            <a href={`mailto:${STUDIO.emailPress}`} className="btn btn-primary">
              <Mail size={15} />
              <span>{STUDIO.emailPress}</span>
            </a>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => copyText("studio", studioBio)}
            >
              {copiedId === "studio" ? <Check size={14} /> : <Copy size={14} />}
              <span>
                {copiedId === "studio"
                  ? lang === "ko"
                    ? "복사됨"
                    : "Copied"
                  : lang === "ko"
                  ? "스튜디오 소개 복사"
                  : "Copy Studio Bio"}
              </span>
            </button>
            <a
              href={TYPEFACE_REPO}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              <span>GitHub (5 Pillars · SIL OFL 1.1)</span>
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* Interactive 5-Pillar HDC Type System Specimen */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-label mono">
                5-PILLAR OPEN-SOURCE FOUNDRY · SANS · HANGUL · MONO · STENCIL/INLINE · 108 ICONS
              </div>
              <h2 className="section-title">HDC Type System — Live Studio</h2>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {PILLAR_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={pillar === tab.key ? "btn btn-primary" : "btn btn-secondary"}
                  style={{ padding: "8px 14px", fontSize: 12 }}
                  onClick={() => selectPillar(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="specimen-box">
            <input
              type="text"
              className="specimen-input mono"
              value={sample}
              onChange={(e) => setSample(e.target.value)}
              placeholder="한글 · English · 0-9 · -> => !== |> :: <>..."
              aria-label="Test HDC Type System"
            />

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 16,
                marginTop: 14,
              }}
            >
              <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span className="mono" style={{ fontSize: 11, opacity: 0.72 }}>
                    WEIGHT (wght): {weight}
                  </span>
                  <div style={{ display: "flex", gap: 4 }}>
                    {WEIGHT_PRESETS.map((fw) => (
                      <button
                        key={fw.weight}
                        type="button"
                        onClick={() => setWeight(fw.weight)}
                        className="mono"
                        style={{
                          fontSize: 10,
                          padding: "2px 6px",
                          borderRadius: 6,
                          border: "1px solid var(--border)",
                          background: weight === fw.weight ? "#22c55e" : "transparent",
                          color: weight === fw.weight ? "#07080a" : "inherit",
                          cursor: "pointer",
                        }}
                      >
                        {fw.label}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="range"
                  min={300}
                  max={700}
                  step={1}
                  value={weight}
                  onChange={(e) => setWeight(Number(e.target.value))}
                  style={{ accentColor: "#22c55e", cursor: "pointer" }}
                />
              </label>

              {activeTab.hasSlant && (
                <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span className="mono" style={{ fontSize: 11, opacity: 0.72 }}>
                    SLANT (slnt): {slant}° (LATIN VARIABLE AXIS)
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={0}
                    step={0.5}
                    value={slant}
                    onChange={(e) => setSlant(Number(e.target.value))}
                    style={{ accentColor: "#22c55e", cursor: "pointer" }}
                  />
                </label>
              )}
            </div>

            <div
              className="specimen-output"
              style={{
                fontFamily: activeTab.fontFamily,
                fontWeight: pillar === "sans" || pillar === "mono" ? weight : snappedWeight,
                fontVariationSettings:
                  pillar === "sans"
                    ? `"wght" ${weight}, "slnt" ${slant}`
                    : pillar === "mono"
                    ? `"wght" ${weight}`
                    : undefined,
                fontVariantLigatures: activeTab.ligatures ? "contextual" : undefined,
                fontFeatureSettings: activeTab.ligatures ? '"calt" 1' : '"kern" 1, "mark" 1',
                fontKerning: "normal",
                marginTop: 18,
              }}
            >
              {sample || activeTab.sample}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
                marginTop: 20,
                paddingTop: 16,
                borderTop: "1px solid var(--border)",
              }}
            >
              <code className="mono" style={{ fontSize: 12, opacity: 0.78, wordBreak: "break-all" }}>
                {CDN_SNIPPET}
              </code>
              <button
                type="button"
                className="icon-pill mono"
                onClick={() => copyText("cdn", CDN_SNIPPET)}
              >
                {copiedId === "cdn" ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedId === "cdn" ? "COPIED" : "COPY 5-PILLAR CDN"}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Brand Asset Downloads */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-label mono">OFFICIAL LOGOS · 5-PILLAR FONTS · SPECIMENS</div>
              <h2 className="section-title">
                {lang === "ko"
                  ? "공식 벡터 & 5기둥 폰트 풀팩 (v1.0)"
                  : "Official Vector & 5-Pillar Font Pack (v1.0)"}
              </h2>
            </div>
          </div>

          <div className="press-grid">
            {BRAND_ASSETS.map((asset) => (
              <div key={asset.file} className="press-card">
                <div
                  style={{
                    height: 110,
                    borderRadius: 14,
                    background: asset.previewBg,
                    border: "1px solid var(--border)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: 20,
                  }}
                >
                  {asset.isFont ? (
                    <span
                      style={{
                        fontFamily: asset.fontFamily,
                        color: "#f5f7fa",
                        fontSize: 24,
                        fontWeight: asset.fontWeight ?? 400,
                        fontVariationSettings:
                          asset.fontSlant !== undefined
                            ? `"wght" ${asset.fontWeight ?? 400}, "slnt" ${asset.fontSlant}`
                            : undefined,
                        fontVariantLigatures: "contextual",
                        fontFeatureSettings: '"calt" 1, "kern" 1',
                      }}
                    >
                      {asset.previewText ?? "hdc 0123 ₩@&%"}
                    </span>
                  ) : (
                    <img
                      src={asset.file}
                      alt={asset.name}
                      style={{ maxHeight: 72, maxWidth: "88%", objectFit: "contain" }}
                    />
                  )}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: 13.5 }}>{asset.name}</span>
                  <a href={asset.file} download className="icon-pill mono">
                    <Download size={13} />
                    <span>DOWNLOAD</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* App Blurbs */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-label mono">APP PRESS BLURBS</div>
              <h2 className="section-title">
                {lang === "ko" ? "앱별 공식 소개 원클릭 복사" : "Ready-to-Use App Descriptions"}
              </h2>
            </div>
          </div>

          <div className="press-grid">
            {FLAGSHIP_APPS.map((app) => {
              const blurb = lang === "ko" ? app.pressBlurbKo : app.pressBlurbEn;
              return (
                <div key={app.slug} className="press-card">
                  <div className="app-card-top">
                    <div className="app-identity">
                      <img
                        src={app.icon}
                        alt={app.nameEn}
                        className="app-icon"
                        style={{ width: 42, height: 42, borderRadius: 11 }}
                      />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 16 }}>
                          {lang === "ko" ? app.nameKo : app.nameEn}
                        </div>
                        <div className="craft-app-tag mono">{app.index}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="icon-pill mono"
                      onClick={() => copyText(app.slug, blurb)}
                    >
                      {copiedId === app.slug ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedId === app.slug ? "OK" : "COPY"}</span>
                    </button>
                  </div>
                  <p className="app-summary">{blurb}</p>
                  <div className="card-actions">
                    <a href={app.icon} download={`${app.slug}-icon.png`} className="icon-pill mono">
                      <Download size={12} />
                      <span>Icon PNG</span>
                    </a>
                    {app.shots[0] && (
                      <a
                        href={app.shots[0]}
                        download={`${app.slug}-screenshot.png`}
                        className="icon-pill mono"
                      >
                        <Download size={12} />
                        <span>Screenshot</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
