"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ARCHIVE_PROJECTS, FLAGSHIP_APPS } from "@/data/apps";
import { BrandWordmark } from "@/components/SiteHeader";
import { useSite } from "@/components/SiteProvider";

function statusText(status: string, lang: "ko" | "en") {
  if (status === "live") return "LIVE";
  if (status === "in_review") return lang === "ko" ? "심사 중" : "In Review";
  if (status === "beta") return lang === "ko" ? "베타" : "Beta";
  return lang === "ko" ? "준비 중" : "Soon";
}

export default function HomePage() {
  const { lang } = useSite();

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div className="hero-eyebrow mono">
            <span className="hero-dot" />
            <span>HDC COMPANY · HQ · HDCHQ.COM</span>
          </div>

          <BrandWordmark className="hero-logo-large" />

          <h1 className="hero-title">Crafted for the curious.</h1>

          <p className="hero-sub">
            {lang === "ko"
              ? "호기심 있는 사람들을 위한 독립 소프트웨어를 만듭니다. AI 논문 연구, 실시간 시장 시그널, 매일의 공기질 도감, 그리고 아이디어가 충돌하는 하늘까지."
              : "Independent software crafted by HDC Company — spanning AI research archives, real-time market signals, tactile daily weather rituals, and a 120Hz living sky for ideas."}
          </p>

          <div className="hero-dock" aria-label="Flagship apps">
            {FLAGSHIP_APPS.map((app) => {
              const hasLive = app.platforms.some((p) => p.status === "live");
              return (
                <a
                  key={app.slug}
                  href={`#app-${app.slug}`}
                  className="dock-chip"
                  style={{ ["--chip-accent" as string]: app.accent }}
                >
                  <img src={app.icon} alt="" className="dock-chip-icon" />
                  <span>{lang === "ko" ? app.nameKo : app.nameEn}</span>
                  <span
                    className={`dock-chip-status mono ${hasLive ? "live" : ""}`}
                  >
                    {hasLive ? "LIVE" : "BETA"}
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Flagship 4 Showcase */}
      <section id="apps" className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-label mono">
                {lang === "ko" ? "FLAGSHIP PORTFOLIO" : "FLAGSHIP PORTFOLIO"}
              </div>
              <h2 className="section-title">
                {lang === "ko" ? "4개의 플래그십 앱" : "Four Flagship Apps"}
              </h2>
            </div>
            <p className="section-desc">
              {lang === "ko"
                ? "각 앱은 하나의 선명한 문제와 손맛에 집중해 설계했습니다. 웹, iPhone, iPad, Mac에서 바로 경험할 수 있습니다."
                : "Each product is built around one clear obsession and tactile craft across Web, iPhone, iPad, and Mac."}
            </p>
          </div>

          <div className="flagship-stack">
            {FLAGSHIP_APPS.map((app) => {
              const isExternal = app.primaryUrl.startsWith("http");
              return (
                <article
                  key={app.slug}
                  id={`app-${app.slug}`}
                  className="app-card"
                  style={{
                    ["--app-accent" as string]: app.accent,
                    ["--app-accent-soft" as string]: app.accentSoft,
                  }}
                >
                  <div className="app-card-content">
                    <div className="app-card-top">
                      <div className="app-identity">
                        <img
                          src={app.icon}
                          alt={app.nameEn}
                          className="app-icon"
                        />
                        <div>
                          <h3 className="app-name">
                            {lang === "ko" ? app.nameKo : app.nameEn}
                          </h3>
                          <p className="app-category">
                            {lang === "ko" ? app.categoryKo : app.categoryEn}
                          </p>
                        </div>
                      </div>
                      <span className="app-index hdc-font">{app.index}</span>
                    </div>

                    <p className="app-tagline">
                      {lang === "ko" ? app.taglineKo : app.taglineEn}
                    </p>

                    <p className="app-summary">
                      {lang === "ko" ? app.summaryKo : app.summaryEn}
                    </p>

                    <ul className="app-highlights">
                      {(lang === "ko" ? app.highlightsKo : app.highlightsEn).map(
                        (item) => (
                          <li key={item}>
                            <span className="app-bullet" />
                            <span>{item}</span>
                          </li>
                        )
                      )}
                    </ul>

                    <div className="platform-row">
                      {app.platforms.map((p) => (
                        <span
                          key={p.key}
                          className={`platform-badge mono ${
                            p.status === "live" ? "live" : ""
                          }`}
                        >
                          <span className={`status-dot ${p.status}`} />
                          <span>{p.label}</span>
                          <span>· {statusText(p.status, lang)}</span>
                        </span>
                      ))}
                    </div>

                    <div className="card-actions">
                      {isExternal ? (
                        <a
                          href={`/go/${app.slug}?src=hq_home`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-primary"
                        >
                          <span>
                            {lang === "ko"
                              ? app.primaryCtaKo
                              : app.primaryCtaEn}
                          </span>
                          <ArrowUpRight size={15} />
                        </a>
                      ) : (
                        <Link href={app.primaryUrl} className="btn btn-primary">
                          <span>
                            {lang === "ko"
                              ? app.primaryCtaKo
                              : app.primaryCtaEn}
                          </span>
                          <ArrowRight size={15} />
                        </Link>
                      )}

                      <Link
                        href={`/apps/${app.slug}`}
                        className="btn btn-secondary"
                      >
                        <span>{lang === "ko" ? "자세히 보기" : "Details"}</span>
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>

                  <div className="app-card-visual">
                    {app.shotAspect === "landscape" ? (
                      <img
                        src={app.shots[0]}
                        alt={`${app.nameEn} preview`}
                        className="shot-landscape"
                      />
                    ) : (
                      <div className="shot-portrait-group">
                        <img
                          src={app.shots[0]}
                          alt={`${app.nameEn} screen 1`}
                          className="shot-portrait"
                        />
                        {app.shots[1] && (
                          <img
                            src={app.shots[1]}
                            alt={`${app.nameEn} screen 2`}
                            className="shot-portrait secondary"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Proof of Craft */}
      <section id="craft" className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-label mono">PROOF OF CRAFT</div>
              <h2 className="section-title">
                {lang === "ko"
                  ? "말보다 디테일로 증명합니다"
                  : "Built with obsessive detail"}
              </h2>
            </div>
            <p className="section-desc">
              {lang === "ko"
                ? "HDC Company는 자체 기하 서체(HDCTypeface)부터 120Hz 물리 엔진, 자동화 파이프라인까지 직접 설계하고 운영합니다."
                : "From a bespoke mathematical vector typeface to 120Hz physics engines and unattended data pipelines, everything is engineered in-house at HDC Company."}
            </p>
          </div>

          <div className="craft-grid">
            {FLAGSHIP_APPS.map((app) => (
              <Link
                key={app.slug}
                href={`/apps/${app.slug}`}
                className="craft-card"
              >
                <div className="craft-app-tag mono">{app.displayKey}</div>
                <div className="craft-number hdc-font">{app.statValue}</div>
                <div className="craft-label">
                  {lang === "ko" ? app.statLabelKo : app.statLabelEn}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Lab & Archive */}
      <section id="archive" className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-label mono">LAB &amp; ARCHIVE</div>
              <h2 className="section-title">
                {lang === "ko" ? "스튜디오 아카이브" : "More from the Lab"}
              </h2>
            </div>
            <p className="section-desc">
              {lang === "ko"
                ? "HDC Company가 꾸준히 실험하고 출시해 온 독립 웹·모바일 프로젝트들입니다."
                : "Earlier standalone releases and experimental software built at HDC Company."}
            </p>
          </div>

          <div className="archive-list">
            {ARCHIVE_PROJECTS.map((item) => (
              <a
                key={item.name}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="archive-row"
              >
                <span className="archive-year hdc-font">{item.year}</span>
                <span className="archive-name">{item.name}</span>
                <span className="archive-desc">
                  {lang === "ko" ? item.descriptionKo : item.descriptionEn}
                </span>
                <span className="archive-badge mono">
                  <span>{item.badge}</span>
                  <ArrowUpRight size={14} />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
