#!/usr/bin/env node
/**
 * HDC Company — Weekly Behavioral Analytics & Growth Feedback Engine
 *
 * Connects GA4 behavioral telemetry (acquisition sources, top clicked app pages,
 * session duration, countries, in-app event funnels) to our marketing loop,
 * outputting actionable "next-week promo focus" recommendations every Monday 09:10 KST.
 *
 * Env vars:
 *   GA4_SERVICE_ACCOUNT_JSON (or GA4_SERVICE_ACCOUNT_PATH)
 *   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
 *
 * CLI flags:
 *   --days=7     Lookback window (default: 7)
 *   --dry-run    Print report without sending Telegram
 */

import crypto from "node:crypto";
import fs from "node:fs";

const WEB_PROPS = [
  { id: "571514574", name: "hdchq.com" },
  { id: "546691773", name: "ArXiv AI Blog" },
];

const APP_PROPS = [
  { id: "510065916", name: "HypeChimp" },
  { id: "489538749", name: "Noonchit" },
  { id: "504603181", name: "Antfolio" },
  { id: "535255243", name: "TickJack" },
  { id: "548092691", name: "Zoom Air" },
];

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
  return `${y}.${m}.${d}`;
}

function loadServiceAccount() {
  if (process.env.GA4_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.GA4_SERVICE_ACCOUNT_JSON);
  }
  if (process.env.GA4_SERVICE_ACCOUNT_PATH) {
    return JSON.parse(fs.readFileSync(process.env.GA4_SERVICE_ACCOUNT_PATH, "utf8"));
  }
  throw new Error("Missing GA4_SERVICE_ACCOUNT_JSON or GA4_SERVICE_ACCOUNT_PATH");
}

async function getAccessToken(sa) {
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
  if (!res.ok) throw new Error(`OAuth HTTP ${res.status}: ${(await res.text()).slice(0, 160)}`);
  const data = await res.json();
  return data.access_token;
}

async function runReport(token, propertyId, body) {
  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );
  if (!res.ok) {
    return { error: `HTTP ${res.status}` };
  }
  return res.json();
}

function fmtSec(sec) {
  const s = Math.round(Number(sec) || 0);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m${rem > 0 ? rem + "s" : ""}`;
}

async function analyzeWeb(token, prop, days) {
  const dateRanges = [{ startDate: `${days}daysAgo`, endDate: "yesterday" }];
  const [sourcesRes, pagesRes, countriesRes, summaryRes] = await Promise.all([
    runReport(token, prop.id, {
      dateRanges,
      dimensions: [{ name: "sessionSourceMedium" }],
      metrics: [{ name: "sessions" }, { name: "activeUsers" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 6,
    }),
    runReport(token, prop.id, {
      dateRanges,
      dimensions: [{ name: "pagePath" }],
      metrics: [
        { name: "screenPageViews" },
        { name: "activeUsers" },
        { name: "userEngagementDuration" },
      ],
      orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
      limit: 8,
    }),
    runReport(token, prop.id, {
      dateRanges,
      dimensions: [{ name: "country" }],
      metrics: [{ name: "activeUsers" }],
      orderBys: [{ metric: { metricName: "activeUsers" }, desc: true }],
      limit: 5,
    }),
    runReport(token, prop.id, {
      dateRanges,
      metrics: [
        { name: "activeUsers" },
        { name: "newUsers" },
        { name: "engagementRate" },
        { name: "averageSessionDuration" },
      ],
    }),
  ]);

  const sVals = summaryRes.rows?.[0]?.metricValues?.map((m) => Number(m.value || 0)) || [0, 0, 0, 0];
  const sources = (sourcesRes.rows || []).map((r) => ({
    source: r.dimensionValues[0].value,
    sessions: Number(r.metricValues[0].value || 0),
    users: Number(r.metricValues[1].value || 0),
  }));
  const pages = (pagesRes.rows || []).map((r) => {
    const views = Number(r.metricValues[0].value || 0);
    const users = Number(r.metricValues[1].value || 0);
    const engSec = Number(r.metricValues[2].value || 0);
    return {
      path: r.dimensionValues[0].value,
      views,
      users,
      avgSec: users > 0 ? engSec / users : 0,
    };
  });
  const countries = (countriesRes.rows || []).map((r) => ({
    country: r.dimensionValues[0].value,
    users: Number(r.metricValues[0].value || 0),
  }));

  return {
    name: prop.name,
    activeUsers: sVals[0],
    newUsers: sVals[1],
    engagementPct: Math.round((sVals[2] || 0) * 100),
    avgSessionSec: sVals[3],
    sources,
    pages,
    countries,
  };
}

async function analyzeApp(token, prop, days) {
  const dateRanges = [{ startDate: `${days}daysAgo`, endDate: "yesterday" }];
  const [eventsRes, countriesRes, summaryRes] = await Promise.all([
    runReport(token, prop.id, {
      dateRanges,
      dimensions: [{ name: "eventName" }],
      metrics: [{ name: "eventCount" }, { name: "activeUsers" }],
      orderBys: [{ metric: { metricName: "eventCount" }, desc: true }],
      limit: 5,
    }),
    runReport(token, prop.id, {
      dateRanges,
      dimensions: [{ name: "country" }],
      metrics: [{ name: "activeUsers" }],
      orderBys: [{ metric: { metricName: "activeUsers" }, desc: true }],
      limit: 3,
    }),
    runReport(token, prop.id, {
      dateRanges,
      metrics: [{ name: "activeUsers" }, { name: "newUsers" }, { name: "userEngagementDuration" }],
    }),
  ]);

  const sVals = summaryRes.rows?.[0]?.metricValues?.map((m) => Number(m.value || 0)) || [0, 0, 0];
  const events = (eventsRes.rows || []).map((r) => ({
    name: r.dimensionValues[0].value,
    count: Number(r.metricValues[0].value || 0),
  }));
  const countries = (countriesRes.rows || []).map((r) => `${r.dimensionValues[0].value}:${r.metricValues[0].value}`);

  return {
    name: prop.name,
    activeUsers: sVals[0],
    newUsers: sVals[1],
    avgSec: sVals[0] > 0 ? sVals[2] / sVals[0] : 0,
    events,
    countries,
  };
}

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
  if (!res.ok) throw new Error(`Telegram HTTP ${res.status}: ${await res.text()}`);
  console.log("Telegram weekly behavior report sent OK.");
}

async function main() {
  const daysArg = process.argv.find((a) => a.startsWith("--days="));
  const days = daysArg ? Math.max(1, Math.min(30, Number(daysArg.split("=")[1]) || 7)) : 7;
  const dryRun = process.argv.includes("--dry-run");

  const sa = loadServiceAccount();
  const token = await getAccessToken(sa);

  const [webs, apps] = await Promise.all([
    Promise.all(WEB_PROPS.map((p) => analyzeWeb(token, p, days))),
    Promise.all(APP_PROPS.map((p) => analyzeApp(token, p, days))),
  ]);

  const hq = webs[0];
  const arxiv = webs[1];

  const lines = [
    `🧠 HDC Company 주간 행동분석 & 그로스 피드백 (${todayKstLabel()} · 최근 ${days}일)`,
    ``,
    `━━ 🌐 hdchq.com 유입 & 클릭 패턴 ━━`,
    `유저 ${hq.activeUsers}명 (신규 ${hq.newUsers}) · 참여율 ${hq.engagementPct}% · 평균체류 ${fmtSec(hq.avgSessionSec)}`,
  ];

  if (hq.sources.length > 0) {
    lines.push(
      `• 유입 채널: ` +
        hq.sources
          .slice(0, 5)
          .map((s) => `${s.source}(${s.sessions})`)
          .join(", ")
    );
  }
  if (hq.countries.length > 0) {
    lines.push(
      `• 국가 TOP: ` + hq.countries.map((c) => `${c.country}(${c.users})`).join(", ")
    );
  }
  if (hq.pages.length > 0) {
    lines.push(`• 인기 페이지 TOP 5:`);
    for (const p of hq.pages.slice(0, 5)) {
      lines.push(`  - ${p.path}: ${p.views}뷰 / ${p.users}명 (${fmtSec(p.avgSec)})`);
    }
  }

  lines.push(
    ``,
    `━━ 📚 ArXiv AI Blog 패턴 ━━`,
    `유저 ${arxiv.activeUsers}명 (신규 ${arxiv.newUsers}) · 참여율 ${arxiv.engagementPct}% · 평균체류 ${fmtSec(arxiv.avgSessionSec)}`
  );
  if (arxiv.sources.length > 0) {
    lines.push(
      `• 유입: ` +
        arxiv.sources
          .slice(0, 4)
          .map((s) => `${s.source}(${s.sessions})`)
          .join(", ")
    );
  }
  if (arxiv.pages.length > 0) {
    lines.push(
      `• 인기 페이지: ` +
        arxiv.pages
          .slice(0, 3)
          .map((p) => `${p.path}(${p.views})`)
          .join(", ")
    );
  }

  const activeApps = apps.filter((a) => a.activeUsers > 0);
  lines.push(``, `━━ 📱 앱 내 행동 패턴 (GA4) ━━`);
  if (activeApps.length === 0) {
    lines.push(`• 최근 ${days}일 활성 이벤트 없음`);
  } else {
    for (const a of activeApps) {
      const evStr = a.events
        .slice(0, 4)
        .map((e) => `${e.name}:${e.count}`)
        .join(", ");
      const cStr = a.countries.length > 0 ? ` [${a.countries.join(", ")}]` : "";
      lines.push(`• ${a.name}: ${a.activeUsers}명 (체류 ${fmtSec(a.avgSec)})${cStr}\n  이벤트: ${evStr}`);
    }
  }

  // Actionable Growth Loop Recommendations
  const topPromoSource = hq.sources.find(
    (s) => !s.source.startsWith("(direct)") && !s.source.startsWith("(not set)")
  );
  const topAppPage = hq.pages.find((p) => p.path.startsWith("/apps/"));

  lines.push(``, `━━ 🎯 다음 주 홍보 화력 피드백 ━━`);
  if (topPromoSource) {
    lines.push(`• 최강 유입 채널: ${topPromoSource.source} (${topPromoSource.sessions}세션) → 이번 주 최우선 드롭`);
  } else {
    lines.push(`• 외부 유입 비중 낮음 → Threads/Reddit/X 링크에 ?utm_source= 부착 강화`);
  }
  if (topAppPage) {
    lines.push(`• 관심 집중 앱: ${topAppPage.path} (${topAppPage.views}뷰) → 숏폼/타래 우선 소재`);
  } else {
    lines.push(`• /apps/* 상세 클릭 확대 필요 → 카드별 직통 링크(/apps/heureka 등) 홍보 활용`);
  }

  const report = lines.join("\n");
  console.log(report);

  if (!dryRun) {
    await sendTelegram(report);
  }
}

main().catch((err) => {
  console.error("Weekly behavior analysis failed:", err.message || err);
  process.exit(1);
});
