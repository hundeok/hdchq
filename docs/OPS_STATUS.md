# HDC Company — Master Ops & Marketing Status

Last Updated: `2026-12-30` (KST)  
Mother Hub: `https://hdchq.com` (`hundeok/hdchq`)  
Open-Source Foundry: `https://github.com/hundeok/hdc-typeface`  
Father Bot (Telegram): `@hdchq_father_bot`  
SSOT Warehouse: Git JSONL (`data/telemetry/`) + Supabase Postgres (`zoom-air` Seoul `saxeweadskjsihstrbvu`, 6 RLS-locked `hdc_ssot_*` tables)

---

## 1. Phase 0 — Mother Hub, Analytics, Indexing & Automation (100% LIVE)
- **hdchq.com 3D Orbital Hub**: 12 zero-duplicate editorial icon cards, official vector platform icons (`iOS / macOS / Android / Web / Windows`), hover-reveal bottom pill, 3D gravity + 12 click reactions on `hdc company` wordmark, `/studio#footsteps` live log.
- **Analytics & Search Indexing**:
  - Vercel Web Analytics (LIVE)
  - Google Analytics 4 (`G-5RN1G8H9KF`, LIVE)
  - Google Search Console (`sitemap.xml` 15 pages, + 2nd verification tag for `hundeok1985@gmail.com` Play Console D-U-N-S `696454054` org upgrade)
  - Bing Webmaster Tools (15 URLs imported, 0 errors)
  - Naver Search Advisor (`sitemap.xml` + `robots.txt` 수집요청 완료)
- **Father Bot Unattended Schedules (GitHub Actions)**:
  - `09:00 KST` (`sync-stores.yml`): Apple App Store Connect API + Google Play store status sync → `footsteps.json` + Telegram alert.
  - `09:05 KST` (`sync-analytics.yml`): Dual-Sink SSOT v2 (Apple Sales/Reviews + GA4 10 properties + GSC SEO + Play Reviews + GitHub + Campaigns → Git Lake + Supabase 6 tables) + Daily Telegram Briefing.
  - `09:10 KST` Mon (`weekly-behavior.yml`): Weekly GA4 behavioral & growth-loop feedback report.
  - `09:30 KST` (`marketing-ops.yml`): Daily marketing rotation briefing → Telegram `@hdchq_father_bot`.

---

## 2. Phase 1 — Marketing Launch Completed (`2026-12-26`)
| Channel | Target / Content | Status | Link |
|---|---|---|---|
| **Disquiet** | All 12 Flagship Products | 승인 대기중 (12/12 완료) | `https://disquiet.io` |
| **Minimal Gallery** | `hdchq.com` | 제출 완료 (1~2주 심사) | `https://minimal.gallery` |
| **Siteinspire** | `hdchq.com` (`HDC Company` 프로필) | In review | `https://www.siteinspire.com` |
| **Reddit (`r/iosapps`)** | `HEUREKA: Idea Sky` (60fps 영문 데모 영상) | **Published** | `https://www.reddit.com/r/iosapps/` |
| **Reddit (`r/ultrawidemasterrace`)** | `1440×3440` | **Published** | `https://www.reddit.com/r/ultrawidemasterrace/` |
| **Threads (`@hdc.hq`)** | 프로필 세팅 + 첫 3단 런칭 타래 (스튜디오·서체·HEUREKA 영상) | **Published** | `https://www.threads.com/@hdc.hq` |
| **GeekNews (`news.hada.io`)** | 계정 가입 & 패스키 복구코드 백업 완료 | `2027-01-02` 7일 제한 해제 대기 (수동 게시 필수) | `https://news.hada.io` |

---

## 3. HDC Type System (Open-Source Foundry — v1.0 ALL 5 PILLARS COMPLETE, SIL OFL 1.1)
- **Pillar 1 (`hdc-sans`)**: 2-axis Variable Font (`wght 300–700`, `slnt -12°–0°`, `27KB` WOFF2, 399 GF Latin Core glyphs) — `fontspector 1.9.3`: **FATAL 0 / WARN 22 / FAIL 2**.
- **Pillar 2 (`hdc-hangul`)**: 2,350 KS Hangul Display (`Light / Regular / Bold`, `33KB` WOFF2).
- **Pillar 3 (`hdc-mono`)**: 640 UPM Coding Monospace Variable (`7.4KB` WOFF2) + **24 geometric coding ligatures** (`->`, `=>`, `!==`, `|>`, `::`, `<>`).
- **Pillar 4 (`hdc-stencil`)**: `HDCStencil` (laser-cut bridge-safe) & `HDCInline` (precision double-line display).
- **Pillar 5 (`hdc-icons`)**: **108 Geometric UI Icons** (3 weights `.ttf/.woff2` + 108 `.svg` + `HDCIcons.tsx` React components).
- **Synced Everywhere**: GitHub (`hundeok/hdc-typeface` `2df6ac8`), **Google Fonts Official Submission (`https://github.com/google/fonts/issues/11901`)**, macOS (`/Users/hdchom4/Library/Fonts/` 20종), `https://hdchq.com/brand/hdc-typeface.css` CDN & `https://hdchq.com/press` Live Studio.

---

## 4. Next Session Queue (다음에 바로 이어갈 순서)
1. **X (Twitter) 런칭 & 광기 1인 스튜디오 페르소나 세팅**
   - 프로필 세팅 + 첫 타래(광기 1인 개발자 톤 — 앱 12개 + 영문·한글 서체 + HEUREKA 영상)
2. **Threads API & X API v2 무인 자동 발행 파이프라인 연결**
   - Meta Developers (`@hdc.hq` Threads API, 무료) + `developer.x.com` (X API v2 Free, 월 500트윗)
   - `scripts/social-autopost.mjs` + GitHub Actions 연동 → 대표님 손 0% 무인 예약 발행 + 매일 아침 '2분 삐끼' 타겟 브리핑
3. **숏폼 (YouTube Shorts / TikTok)** — `HEUREKA` / `숨줌` 15초 세로 숏폼 배포
4. **Product Hunt** — `2027-01-01` `HEUREKA: Idea Sky` 글로벌 런칭
5. **GeekNews (`2027-01-02` 해제)** — `Show GN: ArXiv Research Desk` (대표님 직접 복붙 게시)
6. **HDC Type System 기둥 3~5** — 도착 즉시 `hundeok/hdc-typeface` + `hdchq.com` + 로컬 macOS 동기화
