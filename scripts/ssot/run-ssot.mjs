#!/usr/bin/env node
/**
 * HDC Company — Dual-Sink Single Source of Truth (SSOT) Telemetry Engine
 *
 * Collects from all modular collectors (Apple ASC, GA4 10 properties, GitHub, Campaigns)
 * and persists idempotently into BOTH:
 *   Sink A: Git JSONL Time-Series Lake (data/telemetry/daily/YYYY-MM.jsonl, revenue.jsonl, ...)
 *   Sink B: Supabase Postgres Warehouse (hdc_ssot_* tables via PostgREST upsert)
 *
 * Usage:
 *   node scripts/ssot/run-ssot.mjs --days=3     (daily incremental run)
 *   node scripts/ssot/run-ssot.mjs --days=14    (backfill run)
 */

import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectApple } from "./collectors/apple.mjs";
import { collectGa4 } from "./collectors/ga4.mjs";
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

async function main() {
  const daysArg = process.argv.find((a) => a.startsWith("--days="));
  const days = daysArg ? Math.max(1, Math.min(30, Number(daysArg.split("=")[1]) || 3)) : 3;

  const dates = Array.from({ length: days }, (_, idx) => dateOffsetYmd(idx + 1));
  const startDate = dates[dates.length - 1];
  const endDate = dates[0];
  const todayYmd = dateOffsetYmd(0);

  console.log(`[SSOT] Collecting ${days}d window (${startDate} .. ${endDate}) + today (${todayYmd})`);

  const [apple, ga4, github] = await Promise.all([
    collectApple(dates),
    collectGa4(startDate, endDate),
    collectGithub(todayYmd),
  ]);
  const camp = collectCampaigns(ROOT);

  const payload = {
    dailyMetrics: [...apple.dailyMetrics, ...ga4.dailyMetrics, ...github.dailyMetrics],
    revenueEvents: apple.revenueEvents,
    acquisition: ga4.acquisition,
    campaigns: camp.campaigns,
  };

  console.log(
    `[SSOT] Collected: dailyMetrics=${payload.dailyMetrics.length}, revenue=${payload.revenueEvents.length}, acquisition=${payload.acquisition.length}, campaigns=${payload.campaigns.length}`
  );

  // Sink A: Git JSONL Time-Series Lake
  const gitRes = writeGitLake(ROOT, payload);
  console.log("[SSOT] Sink A (Git Lake):", JSON.stringify(gitRes.totals));

  // Sink B: Supabase Postgres Warehouse
  const supaRes = await writeSupabaseSink(payload);
  console.log("[SSOT] Sink B (Supabase):", JSON.stringify(supaRes));
}

main().catch((err) => {
  console.error("[SSOT] Fatal error:", err.message || err);
  process.exit(1);
});
