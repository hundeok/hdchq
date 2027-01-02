import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  isThreadsConfigured,
  isXConfigured,
  publishToThreads,
  publishToX,
} from "@/lib/social-publish";

export const runtime = "nodejs";
export const maxDuration = 30;

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const ALLOWED_WORKFLOWS = new Set([
  "sync-analytics.yml",
  "sync-stores.yml",
  "marketing-ops.yml",
  "social-autopost.yml",
]);

function envStr(name: string): string {
  return (process.env[name] || "").trim();
}

function supabaseHeaders(): Record<string, string> {
  const key = envStr("SSOT_SUPABASE_SERVICE_KEY");
  const headers: Record<string, string> = {
    apikey: key,
    "Content-Type": "application/json",
  };
  if (!key.startsWith("sb_secret_")) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function sbFetch(tablePath: string, init?: RequestInit) {
  const base = envStr("SSOT_SUPABASE_URL").replace(/\/$/, "");
  if (!base || !envStr("SSOT_SUPABASE_SERVICE_KEY")) {
    throw new Error("Supabase SSOT 환경변수가 설정되지 않았습니다.");
  }
  const res = await fetch(`${base}/rest/v1/${tablePath}`, {
    ...init,
    headers: {
      ...supabaseHeaders(),
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase ${tablePath} HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  return text ? JSON.parse(text) : null;
}

async function tgCall(method: string, payload: Record<string, unknown>) {
  const token = envStr("TELEGRAM_BOT_TOKEN");
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN missing");
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`Telegram ${method} HTTP ${res.status}:`, text.slice(0, 240));
  }
  return text ? JSON.parse(text) : null;
}

async function sendReply(
  chatId: string | number,
  text: string,
  replyMarkup?: Record<string, unknown>
) {
  const safeText = text.length > 3950 ? text.slice(0, 3920) + "\n…(생략)" : text;
  return tgCall("sendMessage", {
    chat_id: chatId,
    text: safeText,
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

async function savePendingAction(actionType: string, payload: Record<string, unknown>): Promise<string> {
  const id = `act_${crypto.randomBytes(6).toString("hex")}`;
  await sbFetch("hdc_telegram_pending_actions", {
    method: "POST",
    body: JSON.stringify({
      id,
      action_type: actionType,
      payload,
      status: "pending",
    }),
  });
  return id;
}

async function loadPendingAction(id: string) {
  const rows = await sbFetch(
    `hdc_telegram_pending_actions?id=eq.${encodeURIComponent(id)}&select=*`
  );
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

async function updatePendingStatus(id: string, status: string) {
  await sbFetch(`hdc_telegram_pending_actions?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

async function fetchLiveSsotSnapshot() {
  const [daily, revenue, acq, seo, reviews, campaigns] = await Promise.all([
    sbFetch("hdc_ssot_daily_metrics?order=metric_date.desc&limit=40"),
    sbFetch("hdc_ssot_revenue_events?order=event_date.desc&limit=10"),
    sbFetch("hdc_ssot_acquisition?order=metric_date.desc,sessions.desc&limit=15"),
    sbFetch("hdc_ssot_seo?order=metric_date.desc,impressions.desc&limit=10"),
    sbFetch("hdc_ssot_reviews?order=review_date.desc&limit=5"),
    sbFetch("hdc_ssot_campaigns?order=campaign_date.desc&limit=10"),
  ]);
  return { daily, revenue, acq, seo, reviews, campaigns };
}

function readLocalQueueSummary() {
  const root = process.cwd();
  const schedPath = path.join(root, "data", "marketing-schedule.json");
  const socialPath = path.join(root, "data", "social-queue.json");
  const schedule = fs.existsSync(schedPath)
    ? JSON.parse(fs.readFileSync(schedPath, "utf8"))
    : { completed: [], queue: [] };
  const social = fs.existsSync(socialPath)
    ? JSON.parse(fs.readFileSync(socialPath, "utf8"))
    : { items: [] };
  return { schedule, social };
}

async function buildStatusReport(): Promise<string> {
  const ssot = await fetchLiveSsotSnapshot();
  const latestDate = ssot.daily?.[0]?.metric_date || "N/A";
  const topDaily = (ssot.daily || [])
    .slice(0, 8)
    .map(
      (r: Record<string, unknown>) =>
        `• ${r.metric_date} | ${r.source}/${r.app_slug}: dl=${r.downloads ?? 0}, active=${r.active_users ?? 0}, sess=${r.sessions ?? 0}`
    )
    .join("\n");

  const revLines = (ssot.revenue || [])
    .slice(0, 5)
    .map(
      (r: Record<string, unknown>) =>
        `• ${r.event_date} | ${r.platform} ${r.app_slug}: ${r.proceeds} ${r.currency} (${r.product_id || r.event_type})`
    )
    .join("\n");

  const acqLines = (ssot.acq || [])
    .slice(0, 5)
    .map(
      (r: Record<string, unknown>) =>
        `• ${r.channel_group} (${r.source_medium}): ${r.sessions} sess`
    )
    .join("\n");

  return [
    `📊 HDC Father Bot 실시간 SSOT 현황 (최신: ${latestDate})`,
    ``,
    `[최근 지표]`,
    topDaily || "• 데이터 없음",
    ``,
    `[최근 매출]`,
    revLines || "• 최근 매출 이벤트 없음",
    ``,
    `[상위 유입 채널]`,
    acqLines || "• 유입 데이터 없음",
    ``,
    `[연동 상태] X API: ${isXConfigured() ? "✅" : "⏳"} | Threads API: ${isThreadsConfigured() ? "✅" : "⏳"} | AI: ${envStr("GEMINI_API_KEY") ? "✅" : "⏳"}`,
  ].join("\n");
}

function buildQueueReport(): string {
  const { schedule, social } = readLocalQueueSummary();
  const upcoming = (schedule.queue || [])
    .slice(0, 6)
    .map((q: Record<string, unknown>) => `• ${q.date} | ${q.channel} — ${q.project}`)
    .join("\n");
  const pendingSocial = (social.items || [])
    .filter((i: Record<string, unknown>) => i.status === "pending")
    .slice(0, 5)
    .map((i: Record<string, unknown>) => `• [${String(i.lang).toUpperCase()}] ${i.notBefore} | ${i.project}`)
    .join("\n");

  return [
    `📅 HDC 마케팅·소셜 예정 큐`,
    ``,
    `[주요 런칭/캠페인]`,
    upcoming || "• 없음",
    ``,
    `[X·스레드 자동 발행 대기 (${(social.items || []).filter((i: Record<string, unknown>) => i.status === "pending").length}건)]`,
    pendingSocial || "• 대기 없음",
  ].join("\n");
}

async function dispatchGitHubWorkflow(workflowFile: string, inputs: Record<string, string> = {}) {
  const pat = envStr("GITHUB_DISPATCH_TOKEN");
  if (!pat) {
    throw new Error("GITHUB_DISPATCH_TOKEN이 설정되지 않아 GitHub Actions를 원격 실행할 수 없습니다.");
  }
  if (!ALLOWED_WORKFLOWS.has(workflowFile)) {
    throw new Error(`허용되지 않은 워크플로우입니다: ${workflowFile}`);
  }
  const res = await fetch(
    `https://api.github.com/repos/hundeok/hdchq/actions/workflows/${workflowFile}/dispatches`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${pat}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ref: "main", inputs }),
    }
  );
  if (!res.ok) {
    throw new Error(`GitHub dispatch HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
}

async function handleNaturalLanguage(chatId: string | number, userText: string) {
  const apiKey = envStr("GEMINI_API_KEY");
  if (!apiKey) {
    await sendReply(
      chatId,
      "ℹ️ 자연어 AI 응답용 `GEMINI_API_KEY`가 아직 연결되지 않았습니다.\n즉시 명령어(`/status`, `/queue`, `/post 내용`, `/sync`, `/help`)는 지금 바로 사용 가능합니다!"
    );
    return;
  }

  const ssot = await fetchLiveSsotSnapshot();
  const { schedule, social } = readLocalQueueSummary();

  const systemPrompt = [
    "You are HDC Father Bot, the chief marketing & telemetry assistant for HDC Company (solo founder Hunduk Cho, https://hdchq.com).",
    "Answer concisely in Korean unless the user asks for English.",
    "Always ground numbers strictly in the provided live SSOT JSON. Never hallucinate metrics.",
    "When the user asks to write/publish a post for X or Threads, call propose_social_post (provide crisp ko_text and/or en_text, keep X text <= 275 chars with ?utm_source=x and Threads text with ?utm_source=threads).",
    "When the user asks to re-sync analytics, send marketing digest, or run social autopost, call propose_dispatch_workflow.",
    "NEVER claim a post was published or workflow was triggered before the user clicks the approval button.",
  ].join(" ");

  const contextBlob = JSON.stringify({
    asOfKst: new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 16),
    xConfigured: isXConfigured(),
    threadsConfigured: isThreadsConfigured(),
    ssot: {
      daily: (ssot.daily || []).slice(0, 25),
      revenue: (ssot.revenue || []).slice(0, 8),
      acquisition: (ssot.acq || []).slice(0, 10),
      seo: (ssot.seo || []).slice(0, 8),
      reviews: (ssot.reviews || []).slice(0, 5),
      campaigns: (ssot.campaigns || []).slice(0, 8),
    },
    upcomingQueue: (schedule.queue || []).slice(0, 6),
    pendingSocialCount: (social.items || []).filter((i: Record<string, unknown>) => i.status === "pending").length,
  });

  const body = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents: [
      {
        role: "user",
        parts: [
          { text: `[LIVE_SSOT_CONTEXT]\n${contextBlob}\n\n[USER_MESSAGE]\n${userText}` },
        ],
      },
    ],
    tools: [
      {
        function_declarations: [
          {
            name: "propose_social_post",
            description:
              "Propose a post to publish to X (@yeshiva2026) and/or Threads (@hdc.hq) with 1-tap user approval buttons.",
            parameters: {
              type: "OBJECT",
              properties: {
                x_text: {
                  type: "STRING",
                  description: "Post text for X (<= 275 chars). Include ?utm_source=x if linking hdchq.com.",
                },
                threads_text: {
                  type: "STRING",
                  description: "Post text for Threads (<= 490 chars). Include ?utm_source=threads if linking hdchq.com.",
                },
                summary: { type: "STRING", description: "Short Korean summary of the post." },
              },
              required: ["x_text", "threads_text"],
            },
          },
          {
            name: "propose_dispatch_workflow",
            description:
              "Propose triggering a GitHub Actions workflow on hundeok/hdchq with 1-tap user approval.",
            parameters: {
              type: "OBJECT",
              properties: {
                workflow_file: {
                  type: "STRING",
                  description: "One of: sync-analytics.yml, sync-stores.yml, marketing-ops.yml, social-autopost.yml",
                },
                reason: { type: "STRING", description: "Short Korean reason." },
              },
              required: ["workflow_file", "reason"],
            },
          },
        ],
      },
    ],
    generationConfig: { temperature: 0.4, maxOutputTokens: 900 },
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errText = await res.text();
    await sendReply(chatId, `⚠️ Gemini 호출 오류 (HTTP ${res.status}): ${errText.slice(0, 180)}`);
    return;
  }

  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const fnCall = parts.find((p: Record<string, unknown>) => p.functionCall)?.functionCall;

  if (fnCall?.name === "propose_social_post") {
    const args = fnCall.args || {};
    const xText = String(args.x_text || "").trim();
    const threadsText = String(args.threads_text || xText).trim();
    const actId = await savePendingAction("social_post", {
      x_text: xText,
      threads_text: threadsText,
    });
    const preview = [
      `✍️ [발행 초안 확인 — 1탭 승인]`,
      ``,
      `[X (@yeshiva2026)]`,
      xText,
      ``,
      `[Threads (@hdc.hq)]`,
      threadsText,
    ].join("\n");
    await sendReply(chatId, preview, {
      inline_keyboard: [
        [
          { text: "✅ X + 스레드 동시 발행", callback_data: `exec:both:${actId}` },
        ],
        [
          { text: "𝕏 X만 발행", callback_data: `exec:x:${actId}` },
          { text: "🧵 스레드만 발행", callback_data: `exec:threads:${actId}` },
        ],
        [{ text: "❌ 취소", callback_data: `cancel:${actId}` }],
      ],
    });
    return;
  }

  if (fnCall?.name === "propose_dispatch_workflow") {
    const wf = String(fnCall.args?.workflow_file || "sync-analytics.yml");
    const reason = String(fnCall.args?.reason || wf);
    const actId = await savePendingAction("dispatch_workflow", { workflow_file: wf });
    await sendReply(
      chatId,
      `⚙️ [GitHub Actions 원격 실행 승인]\n• 워크플로우: ${wf}\n• 사유: ${reason}`,
      {
        inline_keyboard: [
          [
            { text: "✅ 실행 승인", callback_data: `exec:wf:${actId}` },
            { text: "❌ 취소", callback_data: `cancel:${actId}` },
          ],
        ],
      }
    );
    return;
  }

  const textOut = parts
    .map((p: Record<string, unknown>) => (typeof p.text === "string" ? p.text : ""))
    .join("\n")
    .trim();
  await sendReply(chatId, textOut || "응답을 생성하지 못했습니다.");
}

async function handleCallback(callback: Record<string, unknown>) {
  const cbId = String(callback.id || "");
  const data = String(callback.data || "");
  const msg = callback.message as Record<string, unknown> | undefined;
  const chatId = (msg?.chat as Record<string, unknown> | undefined)?.id as string | number | undefined;
  const msgId = msg?.message_id as number | undefined;

  if (!chatId || String(chatId) !== envStr("TELEGRAM_CHAT_ID")) {
    await tgCall("answerCallbackQuery", { callback_query_id: cbId, text: "권한 없음" });
    return;
  }

  if (data.startsWith("cancel:")) {
    const actId = data.slice("cancel:".length);
    await updatePendingStatus(actId, "cancelled").catch(() => {});
    await tgCall("answerCallbackQuery", { callback_query_id: cbId, text: "취소됨" });
    if (msgId) {
      await tgCall("editMessageReplyMarkup", {
        chat_id: chatId,
        message_id: msgId,
        reply_markup: { inline_keyboard: [] },
      });
    }
    await sendReply(chatId, "❌ 요청이 취소되었습니다.");
    return;
  }

  if (data.startsWith("exec:")) {
    const [, mode, actId] = data.split(":");
    const row = await loadPendingAction(actId);
    if (!row || row.status !== "pending") {
      await tgCall("answerCallbackQuery", {
        callback_query_id: cbId,
        text: "이미 처리되었거나 만료된 요청입니다.",
      });
      return;
    }

    await tgCall("answerCallbackQuery", { callback_query_id: cbId, text: "실행 중..." });
    if (msgId) {
      await tgCall("editMessageReplyMarkup", {
        chat_id: chatId,
        message_id: msgId,
        reply_markup: { inline_keyboard: [] },
      });
    }

    try {
      if (row.action_type === "social_post") {
        const p = row.payload as { x_text?: string; threads_text?: string };
        const results: string[] = [];
        if (mode === "both" || mode === "x") {
          const r = await publishToX(p.x_text || p.threads_text || "");
          results.push(`• X: ${r.url}`);
        }
        if (mode === "both" || mode === "threads") {
          const r = await publishToThreads(p.threads_text || p.x_text || "");
          results.push(`• Threads: ${r.url}`);
        }
        await updatePendingStatus(actId, "executed");
        await sendReply(chatId, `✅ 발행 완료!\n${results.join("\n")}`);
        return;
      }

      if (row.action_type === "dispatch_workflow") {
        const p = row.payload as { workflow_file: string };
        await dispatchGitHubWorkflow(p.workflow_file);
        await updatePendingStatus(actId, "executed");
        await sendReply(chatId, `✅ GitHub Actions \`${p.workflow_file}\` 원격 실행 시작됨!`);
        return;
      }
    } catch (err) {
      const msgErr = err instanceof Error ? err.message : String(err);
      await sendReply(chatId, `❌ 실행 실패: ${msgErr}`);
    }
  }
}

export async function GET(req: NextRequest) {
  const secret = envStr("TELEGRAM_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let supabaseOk = false;
  try {
    await sbFetch("hdc_ssot_daily_metrics?select=metric_date&limit=1");
    supabaseOk = true;
  } catch {
    supabaseOk = false;
  }

  return NextResponse.json({
    ok: true,
    model: GEMINI_MODEL,
    supabase_ok: supabaseOk,
    gemini_configured: Boolean(envStr("GEMINI_API_KEY")),
    x_configured: isXConfigured(),
    threads_configured: isThreadsConfigured(),
    github_dispatch_configured: Boolean(envStr("GITHUB_DISPATCH_TOKEN")),
  });
}

export async function POST(req: NextRequest) {
  const secret = envStr("TELEGRAM_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const update = await req.json().catch(() => null);
  if (!update) return NextResponse.json({ ok: true });

  if (update.callback_query) {
    await handleCallback(update.callback_query);
    return NextResponse.json({ ok: true });
  }

  const message = update.message;
  if (!message || !message.chat) return NextResponse.json({ ok: true });

  const chatId = message.chat.id;
  if (String(chatId) !== envStr("TELEGRAM_CHAT_ID")) {
    return NextResponse.json({ ok: true });
  }

  const text = String(message.text || "").trim();
  if (!text) return NextResponse.json({ ok: true });

  try {
    if (text === "/start" || text === "/help") {
      await sendReply(
        chatId,
        [
          "🤖 HDC Father Bot (양방향 제어 v1)",
          "",
          "• /status — 실시간 SSOT (다운로드·매출·유입·연동상태)",
          "• /queue — 예정된 런칭/X·스레드 자동 발행 큐",
          "• /post <문구> — X·스레드 1탭 승인 발행 카드 생성",
          "• /sync — SSOT 즉시 재동기화 (1탭 승인)",
          "",
          "💬 일반 자연어 대화도 가능:",
          '예) "어제 HypeChimp 다운로드랑 유입 1등 채널 알려줘"',
          '예) "HypeChimp 영문으로 X랑 스레드에 올릴 글 써줘"',
        ].join("\n")
      );
    } else if (text === "/status" || text === "/now") {
      await sendReply(chatId, await buildStatusReport());
    } else if (text === "/queue") {
      await sendReply(chatId, buildQueueReport());
    } else if (text.startsWith("/post ")) {
      const content = text.slice("/post ".length).trim();
      const actId = await savePendingAction("social_post", {
        x_text: content,
        threads_text: content,
      });
      await sendReply(chatId, `✍️ [1탭 발행 확인]\n\n${content}`, {
        inline_keyboard: [
          [{ text: "✅ X + 스레드 동시 발행", callback_data: `exec:both:${actId}` }],
          [
            { text: "𝕏 X만", callback_data: `exec:x:${actId}` },
            { text: "🧵 스레드만", callback_data: `exec:threads:${actId}` },
            { text: "❌ 취소", callback_data: `cancel:${actId}` },
          ],
        ],
      });
    } else if (text === "/sync") {
      const actId = await savePendingAction("dispatch_workflow", {
        workflow_file: "sync-analytics.yml",
      });
      await sendReply(chatId, "⚙️ 지금 바로 `sync-analytics.yml` (SSOT 전체 재동기화)를 실행할까요?", {
        inline_keyboard: [
          [
            { text: "✅ 실행 승인", callback_data: `exec:wf:${actId}` },
            { text: "❌ 취소", callback_data: `cancel:${actId}` },
          ],
        ],
      });
    } else {
      await handleNaturalLanguage(chatId, text);
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    await sendReply(chatId, `⚠️ 처리 중 오류: ${errMsg.slice(0, 300)}`);
  }

  return NextResponse.json({ ok: true });
}
