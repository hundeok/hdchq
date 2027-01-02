#!/usr/bin/env node
/**
 * HDC Company — Father Bot Marketing Rotation Dispatcher
 *
 * Reads data/marketing-schedule.json every morning at 09:30 KST.
 * - If any campaign is scheduled for TODAY (KST), pushes a ready-to-publish
 *   briefing (submit URL, title, body, asset path) to @hdchq_father_bot on Telegram.
 * - Pass `--digest` to send an on-demand overview of upcoming drops & progress.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEDULE_PATH = path.resolve(__dirname, "..", "data", "marketing-schedule.json");

function todayKst() {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(kst.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function sendTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.log("[DRY RUN] Telegram env not set. Message preview:\n" + text);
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
    throw new Error(`Telegram API HTTP ${res.status}: ${await res.text()}`);
  }
  console.log("Telegram marketing briefing sent OK.");
}

async function main() {
  const schedule = JSON.parse(fs.readFileSync(SCHEDULE_PATH, "utf8"));
  const today = todayKst();
  const isDigest = process.argv.includes("--digest");

  const doneCount = (schedule.completed || []).length;
  const pending = (schedule.queue || []).filter(
    (q) => q.status === "scheduled" && q.date >= today
  );

  if (isDigest) {
    const recentDone = (schedule.completed || [])
      .slice(-5)
      .map((item) => `• ${item.channel} — ${item.project}`)
      .join("\n");

    const nextFive = pending
      .slice(0, 5)
      .map((item) => `• ${item.date} | ${item.channel}\n  → ${item.project}`)
      .join("\n");

    const msg = [
      `📅 HDC Company 운영·마케팅 현황 요약 (${today})`,
      ``,
      `✅ 완료/접수: ${doneCount}건 | ⏳ 예약 대기: ${pending.length}건`,
      ``,
      `[최근 완료]`,
      recentDone,
      ``,
      `[다음 예정 스케줄 TOP 5]`,
      nextFive,
      ``,
      `[다음 세션 우선순위]`,
      `• 1/5·1/12·1/19 17:01 KST Product Hunt + 17:05 X/스레드 무인 자동 발사 모니터링`,
      `• 레딧 u/HDC_HQ 카르마 20+ 확보 후 r/SideProject · r/typography 재투하`,
      `• HDC Type System 5기둥 글로벌 런칭 (Google Fonts #11901 · Show HN)`,
      ``,
      `상세 문서: https://github.com/hundeok/hdchq/blob/main/docs/OPS_STATUS.md`,
    ].join("\n");

    await sendTelegram(msg);
    return;
  }

  const todaysDrops = pending.filter((q) => q.date === today);
  if (todaysDrops.length === 0) {
    console.log(`No marketing drops scheduled for ${today}. Staying quiet.`);
    return;
  }

  for (const drop of todaysDrops) {
    const msg = [
      `📣 [오늘의 홍보 스케줄 · ${today}]`,
      `채널: ${drop.channel}`,
      `프로젝트: ${drop.project}`,
      `제출 URL: ${drop.submitUrl}`,
      `이미지: ${drop.asset}`,
      ``,
      `[제목]`,
      drop.title,
      ``,
      `[본문]`,
      drop.body,
    ].join("\n");

    await sendTelegram(msg);
  }
}

main().catch((err) => {
  console.error("Marketing ops failed:", err.message || err);
  process.exit(1);
});
