#!/usr/bin/env node
/**
 * HDC Company — Father Bot Daily Unified Revenue & Analytics Engine
 *
 * Aggregates across ALL onboarded HDC Company apps & websites:
 *   1. Apple App Store Connect Sales Reports (all 9+ iOS/macOS apps:
 *      yesterday + 7-day downloads, subscriptions, renewals, developer proceeds)
 *   2. Google Analytics 4 Data API v1beta (all 10 web & Firebase app properties:
 *      yesterday + 7-day active users, views/events) — pure Node.js RS256 JWT
 *
 * Pushes one clean, scannable daily digest to Telegram (@hdchq_father_bot).
 *
 * Env vars:
 *   ASC_KEY_ID, ASC_ISSUER_ID, ASC_PRIVATE_KEY (or ASC_PRIVATE_KEY_PATH), ASC_VENDOR_NUMBER
 *   GA4_SERVICE_ACCOUNT_JSON (optional JSON string) OR GA4_SERVICE_ACCOUNT_PATH (local .json path)
 *   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
 */

import crypto from "node:crypto";
import fs from "node:fs";
import zlib from "node:zlib";

// All 10 onboarded GA4 properties across both Google accounts (hdcho102303 + hundeok1985)
const GA4_PROPERTIES = [
  { id: "571514574", name: "hdchq.com", kind: "web" },
  { id: "546691773", name: "ArXiv AI Blog", kind: "web" },
  { id: "510065916", name: "HypeChimp", kind: "app" },
  { id: "489538749", name: "Noonchit", kind: "app" },
  { id: "504603181", name: "Antfolio", kind: "app" },
  { id: "535255243", name: "TickJack", kind: "app" },
  { id: "548092691", name: "Zoom Air", kind: "app" },
  { id: "510619796", name: "K-Whale", kind: "app" },
  { id: "504468443", name: "TradingJournal", kind: "app" },
  { id: "487265233", name: "CoinDetector", kind: "app" },
];

const DOWNLOAD_TYPES = new Set(["1", "1F", "1T", "F1", "1-B", "1E", "1EP", "1EU"]);
const UPDATE_TYPES = new Set(["7", "7F", "7T", "F7"]);
const IAP_TYPES = new Set(["IA1", "IA9", "IAY", "IAC", "IA1-M", "IA9-M", "IAY-M"]);

function b64url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function todayKstLabel() {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(kst.getUTCDate()).padStart(2, "0");
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return `${y}.${m}.${d} (${days[kst.getUTCDay()]})`;
}

function dateOffsetYmd(daysAgo) {
  const d = new Date(Date.now() - daysAgo * 86400 * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/* ─────────────────────────── 1. APPLE APP STORE CONNECT ─────────────────────────── */

function getAscPrivateKey() {
  if (process.env.ASC_PRIVATE_KEY) {
    return process.env.ASC_PRIVATE_KEY.replace(/\\n/g, "\n");
  }
  if (process.env.ASC_PRIVATE_KEY_PATH) {
    return fs.readFileSync(process.env.ASC_PRIVATE_KEY_PATH, "utf8");
  }
  throw new Error("Missing ASC_PRIVATE_KEY or ASC_PRIVATE_KEY_PATH");
}

function makeAscJwt() {
  const keyId = process.env.ASC_KEY_ID;
  const issuerId = process.env.ASC_ISSUER_ID;
  if (!keyId || !issuerId) throw new Error("Missing ASC_KEY_ID or ASC_ISSUER_ID");
  const key = getAscPrivateKey();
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

async function fetchDailySalesReport(jwt, vendorNumber, reportDate) {
  const params = new URLSearchParams({
    "filter[frequency]": "DAILY",
    "filter[reportDate]": reportDate,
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
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ASC ${reportDate} HTTP ${res.status}: ${errText.slice(0, 160)}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const tsv = zlib.gunzipSync(buf).toString("utf8");
  const lines = tsv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = lines[0].split("\t").map((h) => h.trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split("\t");
    const row = {};
    for (let j = 0; j < headers.length; j++) row[headers[j]] = (cols[j] ?? "").trim();
    row._reportDate = reportDate;
    rows.push(row);
  }
  return rows;
}

async function collectAppleData(days) {
  const vendorNumber = process.env.ASC_VENDOR_NUMBER;
  if (!vendorNumber) throw new Error("Missing ASC_VENDOR_NUMBER");
  const jwt = makeAscJwt();

  // Fetch days in parallel (batches of 7 to stay polite)
  const dates = Array.from({ length: days }, (_, idx) => dateOffsetYmd(idx + 1));
  const allRows = [];
  for (let i = 0; i < dates.length; i += 7) {
    const batch = dates.slice(i, i + 7);
    const results = await Promise.all(
      batch.map((ymd) => fetchDailySalesReport(jwt, vendorNumber, ymd))
    );
    for (const rows of results) allRows.push(...rows);
  }

  const latestDate = dates[0]; // yesterday UTC
  const appDownloads = new Map();
  let totalDownloads = 0;
  let yesterdayDownloads = 0;
  let totalUpdates = 0;
  const revenueEvents = [];
  const proceedsByCurrency = new Map();

  for (const r of allRows) {
    const ptype = r["Product Type Identifier"];
    const units = Number(r["Units"] || 0);
    const proceeds = Number(r["Developer Proceeds"] || 0);
    const price = Number(r["Customer Price"] || 0);
    const title = r["Title"] || r["SKU"];
    const country = r["Country Code"] || "??";
    const curProceeds = r["Currency of Proceeds"] || r["Customer Currency"] || "";
    const curCustomer = r["Customer Currency"] || "";

    if (DOWNLOAD_TYPES.has(ptype) && units > 0) {
      totalDownloads += units;
      if (r._reportDate === latestDate) yesterdayDownloads += units;
      if (!appDownloads.has(title)) appDownloads.set(title, { units: 0, countries: new Map() });
      const entry = appDownloads.get(title);
      entry.units += units;
      entry.countries.set(country, (entry.countries.get(country) || 0) + units);
    } else if (UPDATE_TYPES.has(ptype) && units > 0) {
      totalUpdates += units;
    }

    if (IAP_TYPES.has(ptype) || proceeds > 0) {
      revenueEvents.push({
        date: r._reportDate,
        title,
        units,
        price,
        curCustomer,
        proceeds,
        curProceeds,
        country,
        subscription: r["Subscription"] || "",
        period: r["Period"] || "",
        device: r["Device"] || "",
      });
      if (proceeds > 0 && curProceeds) {
        proceedsByCurrency.set(
          curProceeds,
          (proceedsByCurrency.get(curProceeds) || 0) + proceeds * Math.max(1, units)
        );
      }
    }
  }

  return {
    latestDate,
    rangeStart: dates[dates.length - 1],
    totalDownloads,
    yesterdayDownloads,
    totalUpdates,
    appDownloads,
    revenueEvents,
    proceedsByCurrency,
  };
}

/* ─────────────────────────── 2. GOOGLE ANALYTICS 4 DATA API ─────────────────────────── */

function loadGa4ServiceAccount() {
  if (process.env.GA4_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.GA4_SERVICE_ACCOUNT_JSON);
  }
  if (process.env.GA4_SERVICE_ACCOUNT_PATH) {
    return JSON.parse(fs.readFileSync(process.env.GA4_SERVICE_ACCOUNT_PATH, "utf8"));
  }
  return null;
}

async function getGoogleAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/analytics.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );
  const sig = crypto.sign("RSA-SHA256", Buffer.from(`${header}.${payload}`), sa.private_key);
  const assertion = `${header}.${payload}.${b64url(sig)}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!res.ok) {
    throw new Error(`Google OAuth HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const data = await res.json();
  return data.access_token;
}

async function queryGa4Property(token, prop, days) {
  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${prop.id}:runReport`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        dateRanges: [
          { startDate: "yesterday", endDate: "yesterday", name: "d1" },
          { startDate: `${days}daysAgo`, endDate: "yesterday", name: "dn" },
        ],
        metrics: [
          { name: "activeUsers" },
          { name: "screenPageViews" },
          { name: "eventCount" },
        ],
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    return { ...prop, error: `HTTP ${res.status}`, detail: errText.slice(0, 120) };
  }
  const data = await res.json();
  const rows = data.rows || [];
  let d1Users = 0;
  let dnUsers = 0;
  let dnViews = 0;
  let dnEvents = 0;

  for (const row of rows) {
    const rangeName = row.dimensionValues?.[0]?.value;
    const vals = (row.metricValues || []).map((m) => Number(m.value || 0));
    if (rangeName === "d1" || rows.length === 1) {
      if (rangeName === "d1") {
        d1Users = vals[0] || 0;
      } else {
        dnUsers = vals[0] || 0;
        dnViews = vals[1] || 0;
        dnEvents = vals[2] || 0;
      }
    } else if (rangeName === "dn") {
      dnUsers = vals[0] || 0;
      dnViews = vals[1] || 0;
      dnEvents = vals[2] || 0;
    }
  }
  return { ...prop, d1Users, dnUsers, dnViews, dnEvents };
}

async function collectGa4Data(days) {
  const sa = loadGa4ServiceAccount();
  if (!sa) return null;
  const token = await getGoogleAccessToken(sa);
  const results = await Promise.all(GA4_PROPERTIES.map((p) => queryGa4Property(token, p, days)));
  return results;
}

/* ─────────────────────────── 3. FORMAT & SEND TELEGRAM ─────────────────────────── */

async function sendTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.log("[DRY RUN] Telegram env not set.\n");
    return;
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
  });
  if (!res.ok) {
    throw new Error(`Telegram HTTP ${res.status}: ${await res.text()}`);
  }
  console.log("Telegram daily report sent OK.");
}

async function main() {
  const daysArg = process.argv.find((a) => a.startsWith("--days="));
  const days = daysArg ? Math.max(1, Math.min(30, Number(daysArg.split("=")[1]) || 7)) : 7;
  const dryRun = process.argv.includes("--dry-run");

  const [apple, ga4] = await Promise.all([collectAppleData(days), collectGa4Data(days)]);

  const lines = [
    `📊 HDC Company 데일리 브리핑 · ${todayKstLabel()}`,
    `기준: 어제(${apple.latestDate}) / 최근 ${days}일`,
    ``,
    `━━ 💰 Apple 매출·구독 (${days}일) ━━`,
  ];

  if (apple.revenueEvents.length === 0) {
    lines.push(`• 유료 결제 없음`);
  } else {
    for (const ev of apple.revenueEvents) {
      const subTag = ev.subscription ? ` · ${ev.subscription}` : "";
      lines.push(
        `• ${ev.date.slice(5)} ${ev.title}${subTag}\n  ${ev.price.toLocaleString()} ${ev.curCustomer} → 정산 ${ev.proceeds.toLocaleString()} ${ev.curProceeds} (${ev.country})`
      );
    }
    if (apple.proceedsByCurrency.size > 0) {
      const totals = [...apple.proceedsByCurrency.entries()]
        .map(([cur, amt]) => `${amt.toLocaleString()} ${cur}`)
        .join(" + ");
      lines.push(`▸ 정산 합계: ${totals}`);
    }
  }

  lines.push(
    ``,
    `━━ 📥 App Store 다운로드 ━━`,
    `어제 ${apple.yesterdayDownloads}건 · ${days}일 ${apple.totalDownloads}건 (업데이트 ${apple.totalUpdates}건)`
  );

  if (apple.appDownloads.size > 0) {
    const sorted = [...apple.appDownloads.entries()].sort((a, b) => b[1].units - a[1].units);
    for (const [title, info] of sorted) {
      const cList = [...info.countries.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([c, n]) => `${c}:${n}`)
        .join(", ");
      lines.push(`• ${title}: ${info.units} (${cList})`);
    }
  }

  if (ga4) {
    const webs = ga4.filter((p) => p.kind === "web");
    const apps = ga4.filter((p) => p.kind === "app");

    lines.push(``, `━━ 🌐 웹 트래픽 (GA4 · 어제 / ${days}일) ━━`);
    for (const p of webs) {
      if (p.error) {
        lines.push(`• ${p.name}: 연결 확인 필요 (${p.error})`);
      } else {
        lines.push(`• ${p.name}: ${p.d1Users}명 / ${p.dnUsers}명 (뷰 ${p.dnViews})`);
      }
    }

    lines.push(``, `━━ 📱 앱 활성 유저 (GA4 · 어제 / ${days}일) ━━`);
    const activeApps = apps
      .filter((p) => !p.error && (p.dnUsers > 0 || p.d1Users > 0))
      .sort((a, b) => b.dnUsers - a.dnUsers);
    const quietApps = apps.filter((p) => !p.error && p.dnUsers === 0 && p.d1Users === 0);
    const errApps = apps.filter((p) => p.error);

    if (activeApps.length === 0) {
      lines.push(`• 활성 유저 집계 없음`);
    } else {
      for (const p of activeApps) {
        lines.push(`• ${p.name}: ${p.d1Users}명 / ${p.dnUsers}명 (이벤트 ${p.dnEvents})`);
      }
    }
    if (quietApps.length > 0) {
      lines.push(`• 0명: ${quietApps.map((p) => p.name).join(", ")}`);
    }
    if (errApps.length > 0) {
      lines.push(`• 권한 미연결: ${errApps.map((p) => p.name).join(", ")}`);
    }
  }

  const report = lines.join("\n");
  console.log(report);

  if (!dryRun) {
    await sendTelegram(report);
  }
}

main().catch((err) => {
  console.error("Analytics sync failed:", err.message || err);
  process.exit(1);
});
