#!/usr/bin/env node
/**
 * HDC Company — Father Bot Revenue, Downloads & Telemetry Engine
 *
 * Pulls daily Apple App Store Connect Sales Reports (all apps: downloads,
 * updates/redownloads, subscriptions, renewals, developer proceeds by country)
 * and pushes a concise digest to Telegram (@hdchq_father_bot).
 *
 * Env vars:
 *   ASC_KEY_ID          (Admin / Finance / Sales key ID)
 *   ASC_ISSUER_ID
 *   ASC_PRIVATE_KEY     (PEM string) OR ASC_PRIVATE_KEY_PATH (local .p8 path)
 *   ASC_VENDOR_NUMBER   (8-digit vendor number, e.g. 93456029)
 *   TELEGRAM_BOT_TOKEN  (optional; omit or pass --dry-run to print only)
 *   TELEGRAM_CHAT_ID
 *
 * CLI flags:
 *   --days=7            Number of past days to aggregate (default: 7)
 *   --dry-run           Print report to stdout without sending Telegram
 */

import crypto from "node:crypto";
import fs from "node:fs";
import zlib from "node:zlib";

function b64url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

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
  if (!keyId || !issuerId) {
    throw new Error("Missing ASC_KEY_ID or ASC_ISSUER_ID");
  }
  const key = getAscPrivateKey();
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({
      iss: issuerId,
      iat: now - 30,
      exp: now + 900,
      aud: "appstoreconnect-v1",
    })
  );
  const sig = crypto.sign("sha256", Buffer.from(`${header}.${payload}`), {
    key,
    dsaEncoding: "ieee-p1363",
  });
  return `${header}.${payload}.${b64url(sig)}`;
}

function dateOffsetYmd(daysAgo) {
  // Apple daily sales reports are published for UTC/PST calendar days (typically 1-2 days lag)
  const d = new Date(Date.now() - daysAgo * 86400 * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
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
  const url = `https://api.appstoreconnect.apple.com/v1/salesReports?${params.toString()}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${jwt}`,
      Accept: "application/a-gzip",
    },
  });

  if (res.status === 404) {
    return []; // No sales/downloads recorded on this date (normal)
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ASC salesReports ${reportDate} HTTP ${res.status}: ${errText.slice(0, 200)}`);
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
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = (cols[j] ?? "").trim();
    }
    row._reportDate = reportDate;
    rows.push(row);
  }
  return rows;
}

// Product Type Identifiers:
// 1, 1F, 1T, F1, 1-B = First-time app downloads (iOS/macOS/Universal)
// 7, 7F, 7T, F7      = Updates / Redownloads
// IA1, IA9, IAY, IAC = In-App Purchases & Auto-Renewable Subscriptions
const DOWNLOAD_TYPES = new Set(["1", "1F", "1T", "F1", "1-B", "1E", "1EP", "1EU"]);
const UPDATE_TYPES = new Set(["7", "7F", "7T", "F7"]);
const IAP_TYPES = new Set(["IA1", "IA9", "IAY", "IAC", "IA1-M", "IA9-M", "IAY-M"]);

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
  console.log("Telegram analytics report sent OK.");
}

async function main() {
  const daysArg = process.argv.find((a) => a.startsWith("--days="));
  const days = daysArg ? Math.max(1, Math.min(30, Number(daysArg.split("=")[1]) || 7)) : 7;
  const dryRun = process.argv.includes("--dry-run");

  const vendorNumber = process.env.ASC_VENDOR_NUMBER;
  if (!vendorNumber) {
    throw new Error("Missing ASC_VENDOR_NUMBER");
  }

  const jwt = makeAscJwt();
  const allRows = [];
  const datesChecked = [];

  // Start from 1 day ago (today's daily report is finalized next day)
  for (let i = 1; i <= days; i++) {
    const ymd = dateOffsetYmd(i);
    datesChecked.push(ymd);
    const rows = await fetchDailySalesReport(jwt, vendorNumber, ymd);
    allRows.push(...rows);
  }

  const appDownloads = new Map(); // title -> { units, countries: Map }
  const appUpdates = new Map();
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
      if (!appDownloads.has(title)) {
        appDownloads.set(title, { units: 0, countries: new Map() });
      }
      const entry = appDownloads.get(title);
      entry.units += units;
      entry.countries.set(country, (entry.countries.get(country) || 0) + units);
    } else if (UPDATE_TYPES.has(ptype) && units > 0) {
      appUpdates.set(title, (appUpdates.get(title) || 0) + units);
    }

    if (IAP_TYPES.has(ptype) || proceeds > 0) {
      revenueEvents.push({
        date: r._reportDate,
        title,
        sku: r["SKU"],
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

  const totalDownloads = [...appDownloads.values()].reduce((s, v) => s + v.units, 0);
  const totalUpdates = [...appUpdates.values()].reduce((s, v) => s + v, 0);

  const rangeStart = datesChecked[datesChecked.length - 1];
  const rangeEnd = datesChecked[0];

  const lines = [
    `📊 HDC Company App Store 리포트 (최근 ${days}일: ${rangeStart} ~ ${rangeEnd})`,
    ``,
    `💰 매출/구독 (${revenueEvents.length}건)`,
  ];

  if (revenueEvents.length === 0) {
    lines.push(`• 기간 내 유료 결제 없음`);
  } else {
    for (const ev of revenueEvents) {
      const subTag = ev.subscription ? ` [${ev.subscription}${ev.period ? " · " + ev.period : ""}]` : "";
      lines.push(
        `• ${ev.date} | ${ev.title}${subTag}\n  결제 ${ev.price.toLocaleString()} ${ev.curCustomer} → 정산 ${ev.proceeds.toLocaleString()} ${ev.curProceeds} (${ev.country} · ${ev.device})`
      );
    }
    if (proceedsByCurrency.size > 0) {
      const totals = [...proceedsByCurrency.entries()]
        .map(([cur, amt]) => `${amt.toLocaleString()} ${cur}`)
        .join(" + ");
      lines.push(`→ 정산 합계: ${totals}`);
    }
  }

  lines.push(``, `📥 신규 다운로드 (총 ${totalDownloads}건 · 업데이트/재다운 ${totalUpdates}건)`);
  if (appDownloads.size === 0) {
    lines.push(`• 기간 내 신규 다운로드 없음`);
  } else {
    const sorted = [...appDownloads.entries()].sort((a, b) => b[1].units - a[1].units);
    for (const [title, info] of sorted) {
      const cList = [...info.countries.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([c, n]) => `${c}:${n}`)
        .join(", ");
      lines.push(`• ${title}: ${info.units}건 (${cList})`);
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
