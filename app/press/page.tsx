"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, Copy, Download, Mail } from "lucide-react";
import { FLAGSHIP_APPS, STUDIO } from "@/data/apps";
import { useSite } from "@/components/SiteProvider";

const WEIGHT_PRESETS = [
  { weight: 300, label: "Light 300" },
  { weight: 400, label: "Regular 400" },
  { weight: 500, label: "Medium 500" },
  { weight: 600, label: "SemiBold 600" },
  { weight: 700, label: "Bold 700" },
] as const;

const CDN_SNIPPET = `<link rel="stylesheet" href="https://hdchq.com/brand/hdc-typeface.css" />`;
const TYPEFACE_REPO = "https://github.com/hundeok/hdc-typeface";

type BrandAsset = {
  name: string;
  file: string;
  previewBg: string;
  isFont?: boolean;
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
    name: "HDCTypeface Variable v5.1 (TTF · wght + slnt)",
    file: "/brand/fonts/HDCTypeface-Variable.ttf",
    previewBg: "#07080a",
    isFont: true,
    fontWeight: 500,
    fontSlant: -6,
    previewText: "hdc company 0123",
  },
  {
    name: "HDCTypeface Variable v5.1 (WOFF2 · 27KB)",
    file: "/brand/fonts/HDCTypeface-Variable.woff2",
    previewBg: "#07080a",
    isFont: true,
    fontWeight: 700,
    fontSlant: 0,
    previewText: "ÆØß ₩€© 2026",
  },
  {
    name: "HDCHangulDisplay Light 300 (TTF · 2,350자)",
    file: "/brand/fonts/HDCHangulDisplay-Light.ttf",
    previewBg: "#07080a",
    isFont: true,
    fontWeight: 300,
    previewText: "서울 기하학 서체",
  },
  {
    name: "HDCHangulDisplay Regular 400 (TTF · 2,350자)",
    file: "/brand/fonts/HDCHangulDisplay-Regular.ttf",
    previewBg: "#07080a",
    isFont: true,
    fontWeight: 400,
    previewText: "유레카 · 숨줌 · 피드",
  },
  {
    name: "HDCHangulDisplay Bold 700 (TTF · 2,350자)",
    file: "/brand/fonts/HDCHangulDisplay-Bold.ttf",
    previewBg: "#07080a",
    isFont: true,
    fontWeight: 700,
    previewText: "hdc 서울 2026",
  },
  {
    name: "HDC Hangul Display Specimen (PNG)",
    file: "/brand/hdc-hangul-verification.png",
    previewBg: "#07080a",
  },
];

export default function PressKitPage() {
  const { lang } = useSite();
  const [sample, setSample] = useState("hdc company 서울 · 기하학 타이포그래피 2026");
  const [weight, setWeight] = useState<number>(400);
  const [slant, setSlant] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  const hangulWeight = weight >= 600 ? 700 : weight <= 340 ? 300 : 400;

  const studioBio =
    lang === "ko"
      ? "HDC Company(hdchq.com)는 AI 연구 아카이브(ArXiv Research Desk), 실시간 마켓 시그널(FeedX), 공기질·캐릭터 도감(숨줌), 120Hz 아이디어 게임(HEUREKA) 등 12개 독립 소프트웨어를 직접 설계하고 제작하는 서울 기반 스튜디오입니다."
      : "HDC Company (hdchq.com) is an independent software studio in Seoul building 12 original products including ArXiv Research Desk, FeedX, Zoom Air, and HEUREKA: Idea Sky.";

  return (
    <>
      <section className="detail-hero">
        <div className="container">
          <Link href="/" className="back-link mono">
            <ArrowLeft size={14} />
            <span>{lang === "ko" ? "HDC HQ 홈으로" : "Back to HDC HQ"}</span>
          </Link>
          <div className="section-label mono">PRESS KIT &amp; HDC TYPE SYSTEM v5.1</div>
          <h1 className="hero-title" style={{ fontSize: "clamp(34px, 5vw, 56px)" }}>
            {lang === "ko" ? "프레스킷 & 브랜드 자산" : "Press Kit & Brand Assets"}
          </h1>
          <p className="hero-sub">
            {lang === "ko"
              ? "기사·리뷰·유튜브·뉴스레터 소개에 바로 사용하실 수 있는 HDC Company 공식 로고, 오픈소스 2축 가변 서체(HDC Typeface v5.1 · 399자) + 기하학 한글(HDC Hangul Display · 2,350자), 앱별 소개 문구입니다."
              : "Official HDC Company logos, open-source 2-axis variable HDC Typeface v5.1 (399 GF Latin Core glyphs) + geometric HDC Hangul Display (2,350 KS Hangul), and ready-to-use copy."}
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
              <span>GitHub (SIL OFL 1.1)</span>
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* Interactive HDC Type System v5.1 Variable + Hangul Specimen */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-label mono">
                PILLAR 1 (VARIABLE 2-AXIS · 399 GLYPHS) + PILLAR 2 (HANGUL DISPLAY · 2,350자)
              </div>
              <h2 className="section-title">HDC Type System (Variable &amp; Hangul)</h2>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {WEIGHT_PRESETS.map((fw) => (
                <button
                  key={fw.weight}
                  type="button"
                  className={weight === fw.weight ? "btn btn-primary" : "btn btn-secondary"}
                  style={{ padding: "8px 14px", fontSize: 12 }}
                  onClick={() => setWeight(fw.weight)}
                >
                  {fw.label}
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
              placeholder="한글 · English · 0-9 · ÆØß · !@#$%&₩€©..."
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
                <span className="mono" style={{ fontSize: 11, opacity: 0.72 }}>
                  WEIGHT (wght): {weight} · HANGUL: {hangulWeight}
                </span>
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
            </div>

            <div
              className="specimen-output hdc-font"
              style={{
                fontWeight: hangulWeight,
                fontVariationSettings: `"wght" ${weight}, "slnt" ${slant}`,
                fontKerning: "normal",
                marginTop: 18,
              }}
            >
              {sample || "hdc company 서울 2026"}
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
                <span>{copiedId === "cdn" ? "COPIED" : "COPY WEB CDN"}</span>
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
              <div className="section-label mono">OFFICIAL LOGOS &amp; OPEN-SOURCE TYPE PACK</div>
              <h2 className="section-title">
                {lang === "ko"
                  ? "공식 벡터 & 폰트 팩 (v5.1 + Hangul)"
                  : "Official Vector & Font Pack (v5.1 + Hangul)"}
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
                      className="hdc-font"
                      style={{
                        color: "#f5f7fa",
                        fontSize: 26,
                        fontWeight: asset.fontWeight ?? 400,
                        fontVariationSettings: `"wght" ${asset.fontWeight ?? 400}, "slnt" ${asset.fontSlant ?? 0}`,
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
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{asset.name}</span>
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
