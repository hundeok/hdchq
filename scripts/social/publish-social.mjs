#!/usr/bin/env node
/**
 * HDC Company — Bilingual (KO + EN) Unattended Social Auto-Publisher
 *
 * Publishes the next due item from data/social-queue.json to:
 *   - Official X API v2 (@yeshiva2026) when X_API_* secrets are configured
 *   - Official Meta Threads API (@hdc.hq) when THREADS_* secrets are configured
 *
 * Safe by design:
 *   - Original posts only (no automated replies/follows to strangers)
 *   - Alternates KO & EN across both X and Threads
 *   - Logs published URLs to data/social-queue.json & data/marketing-schedule.json
 *   - Sends a Telegram receipt to @hdchq_father_bot
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isXConfigured, publishXThread } from "./lib/x-client.mjs";
import { isThreadsConfigured, publishThreadsThread } from "./lib/threads-client.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const QUEUE_PATH = path.join(ROOT, "data", "social-queue.json");
const SCHEDULE_PATH = path.join(ROOT, "data", "marketing-schedule.json");

function todayKst() {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

async function sendTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
      }),
    });
  } catch (err) {
    console.warn("Telegram notify failed:", err.message);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const langArg = args.find((a) => a.startsWith("--lang="))?.split("=")[1] || null;
  const idArg = args.find((a) => a.startsWith("--id="))?.split("=")[1] || null;

  const queueData = JSON.parse(fs.readFileSync(QUEUE_PATH, "utf8"));
  const today = todayKst();

  const candidates = (queueData.items || []).filter((item) => {
    if (idArg) return item.id === idArg;
    if (item.status !== "pending") return false;
    if (item.notBefore && item.notBefore > today) return false;
    if (langArg && item.lang !== langArg) return false;
    return true;
  });

  if (candidates.length === 0) {
    console.log(`[social-autopost] No pending social posts due for ${today} (lang=${langArg || "any"}).`);
    return;
  }

  const item = candidates[0];
  const xReady = isXConfigured();
  const threadsReady = isThreadsConfigured();

  console.log(`[social-autopost] Selected: ${item.id} (${item.lang.toUpperCase()} | ${item.appSlug})`);
  console.log(`[social-autopost] Channels ready -> X: ${xReady}, Threads: ${threadsReady}, dryRun: ${dryRun}`);

  if (dryRun) {
    console.log("--- DRY RUN PREVIEW ---");
    for (const [idx, post] of item.posts.entries()) {
      console.log(`[Part ${idx + 1}/${item.posts.length}] (${post.length} chars)\n${post}\n`);
    }
    return;
  }

  const wantX = (item.channels || ["x", "threads"]).includes("x");
  const wantThreads = (item.channels || ["x", "threads"]).includes("threads");

  if ((!wantX || !xReady) && (!wantThreads || !threadsReady)) {
    console.log("[social-autopost] Neither X nor Threads API tokens are configured yet. Skipping publish.");
    return;
  }

  const published = {};
  const errors = [];

  if (wantX && xReady) {
    try {
      const xPosts = item.posts.map((p) => p.replaceAll("{{UTM}}", "x"));
      const res = await publishXThread(xPosts);
      published.x = res[0].url;
      console.log(`[social-autopost] X published OK -> ${published.x}`);
    } catch (err) {
      errors.push(`X: ${err.message}`);
      console.error("[social-autopost] X publish failed:", err.message);
    }
  }

  if (wantThreads && threadsReady) {
    try {
      const thPosts = item.posts.map((p) => p.replaceAll("{{UTM}}", "threads"));
      const res = await publishThreadsThread(thPosts);
      published.threads = res[0].url;
      console.log(`[social-autopost] Threads published OK -> ${published.threads}`);
    } catch (err) {
      errors.push(`Threads: ${err.message}`);
      console.error("[social-autopost] Threads publish failed:", err.message);
    }
  }

  if (Object.keys(published).length > 0) {
    item.status = "published";
    item.publishedAt = new Date().toISOString();
    item.publishedUrls = published;
    queueData.updatedAt = today;
    fs.writeFileSync(QUEUE_PATH, JSON.stringify(queueData, null, 2) + "\n", "utf8");

    // Also append to SSOT marketing-schedule.json
    const schedule = JSON.parse(fs.readFileSync(SCHEDULE_PATH, "utf8"));
    schedule.updatedAt = today;
    for (const [ch, url] of Object.entries(published)) {
      schedule.completed.push({
        date: today,
        channel: ch === "x" ? "X (@yeshiva2026) [Auto]" : "Threads (@hdc.hq) [Auto]",
        project: `${item.project} (${item.lang.toUpperCase()})`,
        status: "published",
        url,
      });
    }
    fs.writeFileSync(SCHEDULE_PATH, JSON.stringify(schedule, null, 2) + "\n", "utf8");

    const lines = [
      `🤖 [자동 발행 완료 · ${item.lang.toUpperCase()}] ${item.project}`,
      ...Object.entries(published).map(([ch, u]) => `• ${ch.toUpperCase()}: ${u}`),
      ...(errors.length ? [`⚠️ 일부 실패: ${errors.join(" / ")}`] : []),
    ];
    await sendTelegram(lines.join("\n"));
  } else if (errors.length > 0) {
    await sendTelegram(`❌ [자동 발행 실패] ${item.id}\n${errors.join("\n")}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("[social-autopost] Fatal:", err);
  process.exit(1);
});
