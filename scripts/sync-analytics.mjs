#!/usr/bin/env node
/**
 * HDC Company — Father Bot Executive Morning Brief (Telegram HTML)
 *
 * Reads live Apple App Store Sales + GA4 10 properties + local SSOT telemetry
 * (SEO keywords from GSC, customer reviews from Apple/Play, acquisition channels)
 * and delivers a concise, scannable Founder Morning Brief to @hdchq_father_bot.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TELEMETRY_DIR = path.resolve(__dirname, "..", "data", "telemetry");

const GA4_PROPERTIES = [
  { id: "571514574", name: "hdchq.com", kind: "web" },
  { id: "546691773", name: "ArXiv Blog", kind: "web" },
  { id: "510065916", name: "HypeChimp", kind: "app" },
  { id: "489538749", name: "Noonchit", kind: "app" },
  { id: "504603181", name: "Antfolio", kind: "app" },
  { id: "535255243", name: "TickJack", kind: "app" },
  { id: "548092691", name: "Zoom Air", kind: "app" },
  { id: "510619796", name: "K-Whale", kind: "app" },
  { id: "504468443", name: "TradingJournal", kind: "app" },
  { id: "487265233", name: "CoinDetector", kind: "app" },
];

const COUNTRY_KO = {
  KR: "한국", US: "미국", GB: "영국", SE: "스웨덴", RU: "러시아",
  JP: "일본", CN: "중국", CA: "캐나다", DE: "독일", FR: "프랑스",
  FRA: "프랑스", KOR: "한국", USA: "미국", IN: "인도", IE: "아일랜드",
};

const DOWNLOAD_TYPES = new Set(["1", "1F", "1T", "F1", "1-B", "1E", "1EP", "1EU"]);
const IAP_TYPES = new Set(["IA1", "IA9", "IAY", "IAC", "IA1-M", "IA9-M", "IAY-M"]);

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function b64url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function todayKstShort() {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const m = kst.getUTCMonth() + 1;
  const d = kst.getUTCDate();
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return `${m}/${d} (${days[kst.getUTCDay()]})`;
}

function dateOffsetYmd(daysAgo) {
  const d = new Date(Date.now() - daysAgo * 86400 * 1000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate()
  ).padStart(2, "0")}`;
}

function readJsonl(filePath) {
  if (!fs.existsSync(filePath)) return [];
  return fs
    .readFileSync(filePath, "utf8")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

/* ─────────────────────────── APPLE SALES ─────────────────────────── */

function makeAscJwt() {
  const keyId = process.env.ASC_KEY_ID;
  const issuerId = process.env.ASC_ISSUER_ID;
  const key = process.env.ASC_PRIVATE_KEY
    ? process.env.ASC_PRIVATE_KEY.replace(/\\n/g, "\n")
    : process.env.ASC_PRIVATE_KEY_PATH
    ? fs.readFileSync(process.env.ASC_PRIVATE_KEY_PATH, "utf8")
    : null;
  if (!keyId || !issuerId || !key) throw new Error("Missing ASC credentials");
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({ iss: issuerId, iat: now - 30, exp: now + 900, aud: "appstoreconnect-v1" })
  );
  const sig = crypto.sign("sha256", Buffer.from(`${header}.${payload}`), {
    key,
    dsaEncoding: "ieee-p1363",
  });
  return `${header}.${payload}.${b64url(sig)}`;
}

async function fetchDaySales(jwt, vendorNumber, ymd) {
  const params = new URLSearchParams({
    "filter[frequency]": "DAILY",
    "filter[reportDate]": ymd,
    "filter[reportSubType]": "SUMMARY",
    "filter[reportType]": "SALES",
    "filter[vendorNumber]": vendorNumber,
    "filter[version]": "1_1",
  });
  const res = await fetch(
    `https://api.appstoreconnect.apple.com/v1/salesReports?${params.toString()}`,
    { headers: { Authorization: `Bearer ${jwt}`, Accept: "application/a-gzip" } }
  );
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`ASC ${ymd} HTTP ${res.status}`);
  const tsv = zlib.gunzipSync(Buffer.from(await res.arrayBuffer())).toString("utf8");
  const lines = tsv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = lines[0].split("\t").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = line.split("\t");
    const row = { _date: ymd };
    headers.forEach((h, idx) => (row[h] = (cols[idx] ?? "").trim()));
    return row;
  });
}

async function collectApple(days) {
  const vendorNumber = process.env.ASC_VENDOR_NUMBER;
  const jwt = makeAscJwt();
  const dates = Array.from({ length: days }, (_, idx) => dateOffsetYmd(idx + 1));
  const allRows = [];
  for (let i = 0; i < dates.length; i += 7) {
    const res = await Promise.all(
      dates.slice(i, i + 7).map((ymd) => fetchDaySales(jwt, vendorNumber, ymd))
    );
    res.forEach((rows) => allRows.push(...rows));
  }

  const latestDate = dates[0];
  const downloads = new Map();
  let totalDl = 0;
  let d1Dl = 0;
  const revenues = [];
  const proceedsByCur = new Map();

  for (const r of allRows) {
    const ptype = r["Product Type Identifier"];
    const units = Number(r["Units"] || 0);
    const proceeds = Number(r["Developer Proceeds"] || 0);
    const price = Number(r["Customer Price"] || 0);
    const title = r["Title"] || r["SKU"];
    const cc = r["Country Code"] || "??";
    const curP = r["Currency of Proceeds"] || r["Customer Currency"] || "";
    const curC = r["Customer Currency"] || "";

    if (DOWNLOAD_TYPES.has(ptype) && units > 0) {
      totalDl += units;
      if (r._date === latestDate) d1Dl += units;
      if (!downloads.has(title)) downloads.set(title, { units: 0, countries: new Map() });
      const e = downloads.get(title);
      e.units += units;
      e.countries.set(cc, (e.countries.get(cc) || 0) + units);
    }
    if (IAP_TYPES.has(ptype) || proceeds > 0) {
      revenues.push({
        date: r._date,
        title,
        price,
        curC,
        proceeds,
        curP,
        cc,
        sub: r["Subscription"] || "",
      });
      if (proceeds > 0 && curP) {
        proceedsByCur.set(curP, (proceedsByCur.get(curP) || 0) + proceeds * Math.max(1, units));
      }
    }
  }

  return { latestDate, totalDl, d1Dl, downloads, revenues, proceedsByCur };
}

/* ─────────────────────────── GA4 DATA ─────────────────────────── */

async function collectGa4(days) {
  const sa = process.env.GA4_SERVICE_ACCOUNT_JSON
    ? JSON.parse(process.env.GA4_SERVICE_ACCOUNT_JSON)
    : process.env.GA4_SERVICE_ACCOUNT_PATH
    ? JSON.parse(fs.readFileSync(process.env.GA4_SERVICE_ACCOUNT_PATH, "utf8"))
    : null;
  if (!sa) return null;

  const now = Math.floor(Date.now() / 1000);
  const h = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const p = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/analytics.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );
  const sig = b64url(crypto.sign("RSA-SHA256", Buffer.from(`${h}.${p}`), sa.private_key));
  const tr = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${h}.${p}.${sig}`,
    }),
  });
  if (!tr.ok) return null;
  const { access_token: token } = await tr.json();
  if (!token) return null;

  return Promise.all(
    GA4_PROPERTIES.map(async (prop) => {
      const res = await fetch(
        `https://analyticsdata.googleapis.com/v1beta/properties/${prop.id}:runReport`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            dateRanges: [
              { startDate: "yesterday", endDate: "yesterday", name: "d1" },
              { startDate: `${days}daysAgo`, endDate: "yesterday", name: "dn" },
            ],
            metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }, { name: "eventCount" }],
          }),
        }
      );
      if (!res.ok) return { ...prop, d1: 0, dn: 0, views: 0, events: 0 };
      const data = await res.json();
      let d1 = 0, dn = 0, views = 0, events = 0;
      for (const row of data.rows || []) {
        const rn = row.dimensionValues?.[0]?.value;
        const vals = (row.metricValues || []).map((m) => Number(m.value || 0));
        if (rn === "d1") d1 = vals[0] || 0;
        else {
          dn = vals[0] || 0;
          views = vals[1] || 0;
          events = vals[2] || 0;
        }
      }
      return { ...prop, d1, dn, views, events };
    })
  );
}

/* ─────────────────────────── LOCAL SSOT ENRICHMENT ─────────────────────────── */

function loadSsotEnrichment(days) {
  const cutoff = dateOffsetYmd(days);

  // 1. SEO keywords (top 3 by impressions in lookback window)
  const seoRaw = readJsonl(path.join(TELEMETRY_DIR, "seo.jsonl")).filter(
    (r) => r.metric_date >= cutoff
  );
  const seoMap = new Map();
  let totalSeoImpr = 0;
  let totalSeoClicks = 0;
  for (const r of seoRaw) {
    totalSeoImpr += r.impressions || 0;
    totalSeoClicks += r.clicks || 0;
    const prev = seoMap.get(r.query) || { query: r.query, clicks: 0, impr: 0, posSum: 0, n: 0 };
    prev.clicks += r.clicks || 0;
    prev.impr += r.impressions || 0;
    prev.posSum += r.position || 0;
    prev.n += 1;
    seoMap.set(r.query, prev);
  }
  const topSeo = [...seoMap.values()]
    .sort((a, b) => b.clicks - a.clicks || b.impr - a.impr)
    .slice(0, 3);

  // 2. Acquisition channels for hdchq.com
  const acqRaw = readJsonl(path.join(TELEMETRY_DIR, "acquisition.jsonl")).filter(
    (r) => r.metric_date >= cutoff && r.entity_id === "hdchq.com"
  );
  const chMap = new Map();
  for (const r of acqRaw) {
    let label = r.source_medium;
    if (label.startsWith("(direct)")) label = "직접";
    else if (label.includes("reddit")) label = "Reddit";
    else if (label.includes("facebook") || label.includes("threads")) label = "Threads/Meta";
    else if (label.includes("google")) label = "Google";
    chMap.set(label, (chMap.get(label) || 0) + (r.sessions || 0));
  }
  const topChannels = [...chMap.entries()].sort((a, b) => b[1] - a[1]);

  // 3. Reviews summary
  const reviews = readJsonl(path.join(TELEMETRY_DIR, "reviews.jsonl")).sort((a, b) =>
    (b.reviewed_at || "").localeCompare(a.reviewed_at || "")
  );
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1)
      : null;

  // 4. Google Play (Android) latest active devices + recent installs/uninstalls
  const curYm = dateOffsetYmd(1).slice(0, 7);
  const prevYm = cutoff.slice(0, 7);
  const dailyFiles = [...new Set([curYm, prevYm])];
  const playRows = dailyFiles
    .flatMap((ym) => readJsonl(path.join(TELEMETRY_DIR, "daily", `${ym}.jsonl`)))
    .filter((r) => r.source === "google_play");

  const playByApp = new Map();
  let playTotalInstalls = 0;
  let playTotalUninstalls = 0;
  for (const r of playRows) {
    const prev = playByApp.get(r.entity_id) || { slug: r.entity_id, latestDate: "", activeDevices: 0, installs: 0, uninstalls: 0 };
    if (r.metric_date >= prev.latestDate) {
      prev.latestDate = r.metric_date;
      prev.activeDevices = r.meta?.active_device_installs ?? r.active_users ?? 0;
    }
    if (r.metric_date >= cutoff) {
      prev.installs += r.downloads || 0;
      prev.uninstalls += r.meta?.daily_uninstalls || 0;
      playTotalInstalls += r.downloads || 0;
      playTotalUninstalls += r.meta?.daily_uninstalls || 0;
    }
    playByApp.set(r.entity_id, prev);
  }
  const playApps = [...playByApp.values()].sort((a, b) => b.activeDevices - a.activeDevices);
  const playTotalActive = playApps.reduce((s, a) => s + a.activeDevices, 0);

  // 5. Google Play (Android) revenue events in lookback window
  const playRevenues = readJsonl(path.join(TELEMETRY_DIR, "revenue.jsonl")).filter(
    (r) => r.platform === "google_play" && r.event_date >= cutoff
  );

  return {
    totalSeoImpr,
    totalSeoClicks,
    topSeo,
    topChannels,
    reviews,
    avgRating,
    playApps,
    playTotalActive,
    playTotalInstalls,
    playTotalUninstalls,
    playRevenues,
  };
}

/* ─────────────────────────── BUILD EXECUTIVE BRIEF ─────────────────────────── */

function fmtMoney(cur, amt) {
  if (cur === "KRW") return `₩${Math.round(amt).toLocaleString()}`;
  if (cur === "USD") return `$${amt.toFixed(2)}`;
  return `${amt.toLocaleString()} ${cur}`;
}

async function sendTelegram(htmlText) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.log("[DRY RUN] Telegram env not set.\n");
    return;
  }
  const safeText = htmlText.length > 4050 ? htmlText.slice(0, 4040) + "\n…" : htmlText;
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: safeText,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });
  if (!res.ok) throw new Error(`Telegram HTTP ${res.status}: ${await res.text()}`);
  console.log("Telegram Executive Brief sent OK.");
}

async function main() {
  const daysArg = process.argv.find((a) => a.startsWith("--days="));
  const days = daysArg ? Math.max(1, Math.min(30, Number(daysArg.split("=")[1]) || 7)) : 7;
  const dryRun = process.argv.includes("--dry-run");

  const [apple, ga4] = await Promise.all([collectApple(days), collectGa4(days)]);
  const ssot = loadSsotEnrichment(days);

  const webProps = (ga4 || []).filter((p) => p.kind === "web");
  const appProps = (ga4 || []).filter((p) => p.kind === "app");
  const totalWebDn = webProps.reduce((s, p) => s + p.dn, 0);
  const totalWebD1 = webProps.reduce((s, p) => s + p.d1, 0);
  const activeApps = appProps.filter((p) => p.dn > 0).sort((a, b) => b.dn - a.dn);

  const combinedProceeds = new Map(apple.proceedsByCur);
  for (const ev of ssot.playRevenues) {
    if (ev.developer_proceeds > 0 && ev.proceeds_currency) {
      combinedProceeds.set(
        ev.proceeds_currency,
        (combinedProceeds.get(ev.proceeds_currency) || 0) + Number(ev.developer_proceeds)
      );
    }
  }
  const totalRevCount = apple.revenues.length + ssot.playRevenues.length;
  const revHeadline =
    combinedProceeds.size > 0
      ? [...combinedProceeds.entries()].map(([c, a]) => fmtMoney(c, a)).join(" + ")
      : "₩0";

  const sections = [];

  // Header + Executive Summary Card
  sections.push(
    `☕️ <b>HDC Company 모닝 브리핑</b> · ${todayKstShort()}\n` +
      `<blockquote><b>최근 ${days}일 핵심 요약</b>\n` +
      `💰 정산 <b>${revHeadline}</b> (${totalRevCount}건) · 📥 iOS <b>${apple.totalDl}</b> / 안드 활성 <b>${ssot.playTotalActive}대</b>\n` +
      `🌐 웹 <b>${totalWebDn}명</b> (어제 +${totalWebD1}) · 🔎 구글 검색 <b>${ssot.totalSeoImpr}노출</b> (${ssot.totalSeoClicks}클릭)</blockquote>`
  );

  // 1. Revenue (Apple + Google Play)
  const allRevLines = [];
  for (const ev of apple.revenues) {
    const cc = COUNTRY_KO[ev.cc] || ev.cc;
    const tag = ev.sub === "Renewal" ? "갱신" : ev.sub || "결제";
    allRevLines.push(
      `• [iOS] <b>${escHtml(ev.title)}</b> (${tag} · ${cc})\n  ${fmtMoney(ev.curC, ev.price)} → 실정산 <b>${fmtMoney(ev.curP, ev.proceeds)}</b> (${ev.date.slice(5)})`
    );
  }
  for (const ev of ssot.playRevenues) {
    const cc = COUNTRY_KO[ev.country_code] || ev.country_code;
    allRevLines.push(
      `• [Android] <b>${escHtml(ev.product_title)}</b> (${ev.event_type} · ${cc})\n  ${fmtMoney(ev.customer_currency, ev.customer_price)} → 추정정산 <b>${fmtMoney(ev.proceeds_currency, ev.developer_proceeds)}</b> (${ev.event_date.slice(5)})`
    );
  }
  if (allRevLines.length > 0) {
    sections.push(`<b>💰 매출 &amp; 구독</b>\n` + allRevLines.join("\n"));
  }

  // 2. Downloads
  if (apple.totalDl > 0) {
    const dlChips = [...apple.downloads.entries()]
      .sort((a, b) => b[1].units - a[1].units)
      .map(([title, info]) => {
        const shortName = title.split(":")[0].split(" - ")[0];
        const cs = [...info.countries.entries()]
          .map(([c, n]) => `${COUNTRY_KO[c] || c}${n > 1 ? ` ${n}` : ""}`)
          .join("·");
        return `• <b>${escHtml(shortName)}</b> ${info.units}건 (${cs})`;
      });
    sections.push(
      `<b>📥 App Store 다운로드</b> (어제 ${apple.d1Dl} · ${days}일 ${apple.totalDl}건)\n` +
        dlChips.join("\n")
    );
  }

  // 2B. Google Play (Android) Installs & Active Devices
  if (ssot.playApps.length > 0) {
    const playLine = ssot.playApps
      .filter((a) => a.activeDevices > 0 || a.installs > 0)
      .map((a) => `<b>${escHtml(a.slug)}</b> ${a.activeDevices}대${a.installs > 0 ? ` (+${a.installs})` : ""}`)
      .join(" · ");
    sections.push(
      `<b>🤖 Google Play (안드로이드)</b> (활성 ${ssot.playTotalActive}대 · ${days}일 설치 +${ssot.playTotalInstalls} / 삭제 -${ssot.playTotalUninstalls})\n` +
        `• ${playLine}`
    );
  }

  // 3. Web & Channels
  if (webProps.length > 0) {
    const chTag =
      ssot.topChannels.length > 0
        ? `  <i>유입: ${ssot.topChannels
            .slice(0, 3)
            .map(([k, v]) => `${k} ${v}`)
            .join(" · ")}</i>`
        : "";
    const webLines = webProps.map(
      (p) => `• <b>${escHtml(p.name)}</b>: 어제 ${p.d1}명 / ${days}일 <b>${p.dn}명</b> (${p.views}뷰)`
    );
    if (chTag) webLines.push(chTag);
    sections.push(`<b>🌐 웹 트래픽</b>\n` + webLines.join("\n"));
  }

  // 4. Google SEO Top Keywords
  if (ssot.topSeo.length > 0) {
    const seoLines = ssot.topSeo.map((s) => {
      const q = s.query.length > 36 ? s.query.slice(0, 36) + "…" : s.query;
      const avgPos = (s.posSum / s.n).toFixed(1);
      return `• <code>${escHtml(q)}</code> — ${s.impr}노출 · ${avgPos}위${s.clicks > 0 ? ` · <b>${s.clicks}클릭</b>` : ""}`;
    });
    sections.push(`<b>🔎 구글 검색 유입 TOP ${ssot.topSeo.length}</b>\n` + seoLines.join("\n"));
  }

  // 5. App Activity & Reviews
  const appBits = [];
  if (activeApps.length > 0) {
    appBits.push(
      `• 활성 앱: ` + activeApps.map((a) => `<b>${escHtml(a.name)}</b> ${a.dn}명`).join(" · ")
    );
  }
  if (ssot.reviews.length > 0) {
    const latest = ssot.reviews[0];
    const cc = COUNTRY_KO[latest.territory] || latest.territory;
    appBits.push(
      `• 누적 리뷰 ${ssot.reviews.length}건 (평균 ★${ssot.avgRating}) · 최근: <b>${escHtml(latest.app_slug)}</b> ★${latest.rating} (${cc})`
    );
  }
  if (appBits.length > 0) {
    sections.push(`<b>📱 앱 활성 &amp; 리뷰</b>\n` + appBits.join("\n"));
  }

  // 6. Dynamic 1-Line Founder Takeaway
  const insights = [];
  const topExt = ssot.topChannels.find(([k]) => k !== "직접");
  if (topExt) {
    insights.push(`외부 유입 1위는 <b>${topExt[0]}</b>(${topExt[1]}세션) — 다음 홍보도 이 채널 우선 공략`);
  }
  if (apple.revenues.length > 0) {
    insights.push(`유료 갱신 발생(${escHtml(apple.revenues[0].title)}) — 유지 고객 대상 업데이트 우선순위 높음`);
  }
  if (ssot.totalSeoClicks > 0) {
    insights.push(`구글 자연검색 클릭 발생 중(${ssot.totalSeoClicks}회) — 블로그·문서 축적 효과 가시화`);
  }
  if (insights.length > 0) {
    sections.push(`<b>💡 오늘의 포인트</b>\n` + insights.slice(0, 2).map((x) => `• ${x}`).join("\n"));
  }

  const html = sections.join("\n\n");
  console.log(html);

  if (!dryRun) {
    await sendTelegram(html);
  }
}

main().catch((err) => {
  console.error("Morning brief failed:", err.message || err);
  process.exit(1);
});
