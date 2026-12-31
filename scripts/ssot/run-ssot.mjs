#!/usr/bin/env node
/**
 * HDC Company — Dual-Sink Single Source of Truth (SSOT) Telemetry Engine v2.1
 *
 * Fault-isolated modular collectors (one transient API outage never drops other sources):
 *   - apple.mjs          (App Store daily downloads, updates, subscriptions & proceeds)
 *   - apple-reviews.mjs  (App Store 9-app customer reviews & star ratings)
 *   - ga4.mjs            (GA4 10 web/app properties: users, views, events, acquisition)
 *   - gsc.mjs            (Google Search Console daily SEO queries, clicks, impressions, CTR)
 *   - play-reviews.mjs   (Google Play Android reviews via androidpublisher API)
 *   - play-stats.mjs     (Google Play Android installs, active devices & sales ZIPs)
 *   - github.mjs         (Open-source repo stars, forks, issues)
 *   - campaigns.mjs      (Marketing launch drop log)
 *
 * Dual Sinks:
 *   - Sink A: Git JSONL Time-Series Lake (data/telemetry/*)
 *   - Sink B: Supabase Postgres Warehouse (hdc_ssot_* tables via PostgREST upsert)
 */

import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectApple } from "./collectors/apple.mjs";
import { collectAppleReviews } from "./collectors/apple-reviews.mjs";
import { collectGa4 } from "./collectors/ga4.mjs";
import { collectGsc } from "./collectors/gsc.mjs";
import { collectPlayReviews } from "./collectors/play-reviews.mjs";
import { collectPlayStats } from "./collectors/play-stats.mjs";
import { collectGithub } from "./collectors/github.mjs";
import { collectCampaigns } from "./collectors/campaigns.mjs";
import { writeGitLake } from "./sinks/git-lake.mjs";
import { writeSupabaseSink } from "./sinks/supabase.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");

function dateOffsetYmd(daysAgo) {
  const d = new Date(Date.now() - daysAgo * 86400 * 1000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate()
  ).padStart(2, "0")}`;
}

async function safeCollect(name, fn, fallback) {
  try {
    return await fn();
  } catch (err) {
    console.warn(`[SSOT v2.1] Collector "${name}" failed (isolated): ${err.message || err}`);
    return fallback;
  }
}

async function main() {
  const daysArg = process.argv.find((a) => a.startsWith("--days="));
  const days = daysArg ? Math.max(1, Math.min(30, Number(daysArg.split("=")[1]) || 7)) : 7;

  const dates = Array.from({ length: days }, (_, idx) => dateOffsetYmd(idx + 1));
  const startDate = dates[dates.length - 1];
  const endDate = dates[0];
  const todayYmd = dateOffsetYmd(0);

  console.log(`[SSOT v2.1] Collecting ${days}d window (${startDate} .. ${endDate}) + today (${todayYmd})`);

  const [apple, appleRev, ga4, gsc, playRev, playStats, github] = await Promise.all([
    safeCollect("apple", () => collectApple(dates), { dailyMetrics: [], revenueEvents: [] }),
    safeCollect("apple-reviews", () => collectAppleReviews(), { reviews: [] }),
    safeCollect("ga4", () => collectGa4(startDate, endDate), { dailyMetrics: [], acquisition: [] }),
    safeCollect("gsc", () => collectGsc(startDate, endDate), { seoRows: [] }),
    safeCollect("play-reviews", () => collectPlayReviews(), { reviews: [] }),
    safeCollect("play-stats", () => collectPlayStats(startDate, endDate), {
      dailyMetrics: [],
      revenueEvents: [],
    }),
    safeCollect("github", () => collectGithub(todayYmd), { dailyMetrics: [] }),
  ]);
  const camp = collectCampaigns(ROOT);

  const payload = {
    dailyMetrics: [
      ...apple.dailyMetrics,
      ...ga4.dailyMetrics,
      ...playStats.dailyMetrics,
      ...github.dailyMetrics,
    ],
    revenueEvents: [...apple.revenueEvents, ...playStats.revenueEvents],
    acquisition: ga4.acquisition,
    campaigns: camp.campaigns,
    reviews: [...appleRev.reviews, ...playRev.reviews],
    seoRows: gsc.seoRows,
  };

  console.log(
    `[SSOT v2.1] Collected: dailyMetrics=${payload.dailyMetrics.length}, revenue=${payload.revenueEvents.length}, acquisition=${payload.acquisition.length}, reviews=${payload.reviews.length}, seo=${payload.seoRows.length}, campaigns=${payload.campaigns.length}`
  );

  // Sink A: Git JSONL Time-Series Lake
  const gitRes = writeGitLake(ROOT, payload);
  console.log("[SSOT v2.1] Sink A (Git Lake):", JSON.stringify(gitRes.totals));

  // Sink B: Supabase Postgres Warehouse
  const supaRes = await writeSupabaseSink(payload);
  console.log("[SSOT v2.1] Sink B (Supabase):", JSON.stringify(supaRes));
}

main().catch((err) => {
  console.error("[SSOT v2.1] Fatal error:", err.message || err);
  process.exit(1);
});
