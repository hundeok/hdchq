"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Download, Mail } from "lucide-react";
import { FLAGSHIP_APPS, STUDIO } from "@/data/apps";
import { useSite } from "@/components/SiteProvider";

const BRAND_ASSETS = [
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
    name: "HDCTypeface Specimen (SVG)",
    file: "/brand/hdc-typeface-specimen-outlined.svg",
    previewBg: "#07080a",
  },
  {
    name: "HDCTypeface Regular (TTF)",
    file: "/brand/HDCTypeface-Regular.ttf",
    previewBg: "#07080a",
    isFont: true,
  },
];

export default function PressKitPage() {
  const { lang } = useSite();
  const [sample, setSample] = useState("hdc company 0123456789");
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

  const studioBio =
    lang === "ko"
      ? "HDC Company(hdchq.com)는 'Crafted for the curious.'를 모토로 AI 연구 아카이브(ArXiv Research Desk), 실시간 마켓 시그널(FeedX), 공기질·캐릭터 도감(숨줌), 120Hz 아이디어 게임(HEUREKA)을 직접 설계하고 제작하는 독립 소프트웨어 스튜디오입니다."
      : "HDC Company (hdchq.com) is an independent software studio crafting tactile tools and living worlds for the curious — including ArXiv Research Desk, FeedX, Zoom Air, and HEUREKA: Idea Sky.";

  return (
    <>
      <section className="detail-hero">
        <div className="container">
          <Link href="/" className="back-link mono">
            <ArrowLeft size={14} />
            <span>{lang === "ko" ? "HDC HQ 홈으로" : "Back to HDC HQ"}</span>
          </Link>
          <div className="section-label mono">PRESS KIT &amp; BRAND SYSTEM</div>
          <h1 className="hero-title" style={{ fontSize: "clamp(34px, 5vw, 56px)" }}>
            {lang === "ko" ? "프레스킷 & 브랜드 자산" : "Press Kit & Brand Assets"}
          </h1>
          <p className="hero-sub">
            {lang === "ko"
              ? "기사·리뷰·유튜브·뉴스레터 소개에 바로 사용하실 수 있는 HDC Company 공식 로고, 자체 기하 서체(HDCTypeface), 앱별 소개 문구입니다."
              : "Official HDC Company logos, custom geometric typeface specimen, and ready-to-use copy for journalists, creators, and newsletters."}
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
          </div>
        </div>
      </section>

      {/* Interactive HDCTypeface Specimen */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-label mono">BESPOKE TYPEFACE</div>
              <h2 className="section-title">HDC Typeface (a–z · 0–9)</h2>
            </div>
            <a
              href="/brand/HDCTypeface-Regular.ttf"
              download
              className="btn btn-secondary"
            >
              <Download size={14} />
              <span>HDCTypeface-Regular.ttf</span>
            </a>
          </div>

          <div className="specimen-box">
            <input
              type="text"
              className="specimen-input mono"
              value={sample}
              onChange={(e) => setSample(e.target.value.toLowerCase())}
              placeholder="type lowercase a-z or 0-9..."
              aria-label="Test HDCTypeface"
            />
            <div className="specimen-output hdc-font">
              {sample || "hdc company"}
            </div>
          </div>
        </div>
      </section>

      {/* Brand Asset Downloads */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-label mono">OFFICIAL LOGOS</div>
              <h2 className="section-title">
                {lang === "ko" ? "공식 벡터 로고 팩" : "Official Vector Pack"}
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
                      style={{ color: "#f5f7fa", fontSize: 28 }}
                    >
                      a b c 0 1 2 3
                    </span>
                  ) : (
                    <img
                      src={asset.file}
                      alt={asset.name}
                      style={{ maxHeight: 62, maxWidth: "85%", objectFit: "contain" }}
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
                    <span>SVG/TTF</span>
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
                    <a
                      href={app.shots[0]}
                      download={`${app.slug}-screenshot.png`}
                      className="icon-pill mono"
                    >
                      <Download size={12} />
                      <span>Screenshot PNG</span>
                    </a>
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
