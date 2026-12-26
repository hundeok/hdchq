#!/usr/bin/env node
/**
 * HDC Company — Automated Store Status Sync
 *
 * Syncs live multi-platform status from:
 *   1. Apple App Store Connect API (iOS, macOS, visionOS, TestFlight)
 *   2. Google Play Store public availability check (Android catch-up)
 *
 * Writes deterministic output to data/store-status.json ONLY when app states change,
 * preventing unnecessary commits or Vercel rebuilds.
 *
 * Required env vars:
 *   ASC_KEY_ID
 *   ASC_ISSUER_ID
 *   ASC_PRIVATE_KEY (PEM contents) OR ASC_PRIVATE_KEY_PATH (local .p8 path)
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUTPUT_PATH = path.join(ROOT, "data", "store-status.json");
const FOOTSTEPS_PATH = path.join(ROOT, "data", "footsteps.json");

const PLAT_LABELS = {
  ios: "iOS",
  macos: "macOS",
  android: "Android",
  visionos: "visionOS",
};

function formatKstDate(date = new Date()) {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(kst.getUTCDate()).padStart(2, "0");
  return `${y}.${m}.${d}`;
}

function appendAutoFootsteps(prevApps, nextApps) {
  if (!prevApps) return 0;
  let footsteps = { schemaVersion: 1, entries: [] };
  if (fs.existsSync(FOOTSTEPS_PATH)) {
    try {
      footsteps = JSON.parse(fs.readFileSync(FOOTSTEPS_PATH, "utf8"));
    } catch {
      footsteps = { schemaVersion: 1, entries: [] };
    }
  }
  const existingIds = new Set(footsteps.entries.map((e) => e.id));
  const today = formatKstDate();
  const dateSlug = today.replace(/\./g, "-");
  const newEntries = [];

  for (const [slug, nextApp] of Object.entries(nextApps)) {
    const prevApp = prevApps[slug];
    if (!prevApp) continue;
    for (const [pkey, nextPlat] of Object.entries(nextApp.platforms || {})) {
      const prevPlat = prevApp.platforms?.[pkey];
      const platLabel = PLAT_LABELS[pkey] || pkey.toUpperCase();
      const ver = nextPlat.version ? ` v${nextPlat.version}` : "";

      // Case 1: Newly went LIVE (beta / in_review / draft -> live)
      if (nextPlat.status === "live" && prevPlat?.status !== "live") {
        const id = `${dateSlug}-${slug}-${pkey}-live`;
        if (!existingIds.has(id)) {
          newEntries.push({
            id,
            date: today,
            type: "RELEASE",
            appSlug: slug,
            titleKo: `${nextApp.name} ${platLabel}${ver} 정식 출시`,
            titleEn: `${nextApp.name} ${platLabel}${ver} Now Live`,
            detailKo: `파더봇 자동 감지: ${nextApp.name} ${platLabel} 스토어 정식 출시 완료.`,
            detailEn: `Auto-detected by Father Bot: ${nextApp.name} is now live on ${platLabel}.`,
            auto: true,
          });
        }
      }
      // Case 2: Already LIVE and version bumped
      else if (
        nextPlat.status === "live" &&
        prevPlat?.status === "live" &&
        nextPlat.version &&
        prevPlat.version &&
        nextPlat.version !== prevPlat.version
      ) {
        const id = `${dateSlug}-${slug}-${pkey}-v${nextPlat.version}`;
        if (!existingIds.has(id)) {
          newEntries.push({
            id,
            date: today,
            type: "UPDATE",
            appSlug: slug,
            titleKo: `${nextApp.name} ${platLabel} v${nextPlat.version} 업데이트 LIVE`,
            titleEn: `${nextApp.name} ${platLabel} v${nextPlat.version} Update Live`,
            detailKo: `파더봇 자동 감지: v${prevPlat.version} → v${nextPlat.version} 스토어 업데이트 반영.`,
            detailEn: `Auto-detected update from v${prevPlat.version} to v${nextPlat.version} on ${platLabel}.`,
            auto: true,
          });
        }
      }
    }
  }

  if (newEntries.length > 0) {
    footsteps.entries = [...newEntries, ...footsteps.entries].slice(0, 60);
    fs.writeFileSync(FOOTSTEPS_PATH, JSON.stringify(footsteps, null, 2) + "\n", "utf8");
  }
  return newEntries;
}

async function notifyTelegram(newEntries) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId || newEntries.length === 0) return;

  const lines = [
    "🚀 *HDC HQ Father Bot — 스토어 자동 동기화 리포트*",
    "",
    ...newEntries.map((e) => `• *${e.titleKo}*\n  _${e.detailKo}_`),
    "",
    "🌐 https://hdchq.com/studio#footsteps",
  ];

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join("\n"),
        parse_mode: "Markdown",
        disable_web_page_preview: true,
      }),
    });
    if (!res.ok) {
      console.warn("Telegram notify failed:", res.status);
    } else {
      console.log(`Sent Telegram notification (${newEntries.length} update(s)).`);
    }
  } catch (err) {
    console.warn("Telegram notify error:", err.message || err);
  }
}

// Known Android package mappings (Apple ID -> Google Play package + pre-launch fallback)
const ANDROID_REGISTRY = {
  "6843999290": {
    slug: "arxiv",
    packageId: "com.hundeok.arxivdesk",
    prelaunchStatus: "beta",
    prelaunchNoteKo: "비공개 테스트 활성",
    prelaunchNoteEn: "Closed Testing Active",
  },
  "6843986331": {
    slug: "feedx",
    packageId: "com.hundeok.feedx",
    prelaunchStatus: "beta",
    prelaunchNoteKo: "비공개 테스트 활성",
    prelaunchNoteEn: "Closed Testing Active",
  },
  "6746411569": {
    slug: "noonchit",
    packageId: "com.hundeok.noonchit",
    prelaunchStatus: "live",
  },
  "6752892146": {
    slug: "antfolio",
    packageId: "com.hundeok.antfolio",
    prelaunchStatus: "live",
  },
  "6753946634": {
    slug: "hypechimp",
    packageId: "com.hundeok.hypechimp",
    prelaunchStatus: "live",
  },
  "6793008584": {
    slug: "tickjack",
    packageId: "com.hundeok.tickjack",
    prelaunchStatus: "draft",
  },
};

const SLUG_BY_APPLE_ID = {
  "6843999290": "arxiv",
  "6843986331": "feedx",
  "6844007448": "zoomair",
  "6849515806": "heureka",
  "6842867488": "tradesniper",
  "6746411569": "noonchit",
  "6752892146": "antfolio",
  "6753946634": "hypechimp",
  "6793008584": "tickjack",
};

function b64url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function loadPrivateKey() {
  if (process.env.ASC_PRIVATE_KEY) {
    return process.env.ASC_PRIVATE_KEY.replace(/\\n/g, "\n");
  }
  if (process.env.ASC_PRIVATE_KEY_PATH) {
    return fs.readFileSync(process.env.ASC_PRIVATE_KEY_PATH, "utf8");
  }
  throw new Error("Missing ASC_PRIVATE_KEY or ASC_PRIVATE_KEY_PATH");
}

function makeAscToken() {
  const keyId = process.env.ASC_KEY_ID;
  const issuerId = process.env.ASC_ISSUER_ID;
  if (!keyId || !issuerId) {
    throw new Error("Missing ASC_KEY_ID or ASC_ISSUER_ID");
  }
  const privateKey = loadPrivateKey();
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({
      iss: issuerId,
      iat: now,
      exp: now + 1200,
      aud: "appstoreconnect-v1",
    })
  );
  const signingInput = `${header}.${payload}`;
  const sig = crypto.sign("sha256", Buffer.from(signingInput), {
    key: privateKey,
    dsaEncoding: "ieee-p1363",
  });
  return `${signingInput}.${b64url(sig)}`;
}

async function ascGet(url, token) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`ASC HTTP ${res.status} on ${url}`);
  }
  return res.json();
}

const REVIEW_STATES = new Set([
  "WAITING_FOR_REVIEW",
  "IN_REVIEW",
  "PENDING_DEVELOPER_RELEASE",
  "PENDING_APPLE_RELEASE",
  "PROCESSING_FOR_APP_STORE",
]);

function summarizeApplePlatform(versions, buildsForPlatform, appleId) {
  const live = versions.find((v) => v.state === "READY_FOR_SALE");
  const inReview = versions.find((v) => REVIEW_STATES.has(v.state));
  const prepare = versions.find((v) => v.state === "PREPARE_FOR_SUBMISSION");
  const activeBetaBuild = buildsForPlatform.find(
    (b) => b.state === "VALID" && !b.expired
  );

  const storeUrl = `https://apps.apple.com/kr/app/id${appleId}`;

  if (live) {
    return {
      status: "live",
      version: live.version,
      pendingVersion: inReview?.version || prepare?.version || null,
      pendingState: inReview?.state || prepare?.state || null,
      url: storeUrl,
    };
  }
  if (inReview) {
    return {
      status: "in_review",
      version: inReview.version,
      pendingVersion: null,
      pendingState: inReview.state,
      url: null,
    };
  }
  if (activeBetaBuild) {
    return {
      status: "beta",
      version: activeBetaBuild.version || prepare?.version || "1.0",
      build: activeBetaBuild.build,
      pendingVersion: null,
      pendingState: prepare?.state || "TESTFLIGHT",
      url: null,
    };
  }
  return {
    status: "draft",
    version: prepare?.version || versions[0]?.version || null,
    pendingVersion: null,
    pendingState: prepare?.state || versions[0]?.state || null,
    url: null,
  };
}

async function checkGooglePlay(pkgInfo) {
  const url = `https://play.google.com/store/apps/details?id=${pkgInfo.packageId}&hl=ko&gl=kr`;
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; HDCHQStoreSync/1.0)",
      },
      redirect: "follow",
    });
    if (res.ok) {
      const html = await res.text();
      if (html.includes(pkgInfo.packageId) && !html.includes("Requested URL was not found")) {
        return {
          status: "live",
          packageId: pkgInfo.packageId,
          url: `https://play.google.com/store/apps/details?id=${pkgInfo.packageId}`,
        };
      }
    }
  } catch {
    // Fall through to prelaunch fallback on transient network failure
  }
  return {
    status: pkgInfo.prelaunchStatus || "coming_soon",
    packageId: pkgInfo.packageId,
    url: null,
    noteKo: pkgInfo.prelaunchNoteKo || null,
    noteEn: pkgInfo.prelaunchNoteEn || null,
  };
}

async function main() {
  const token = makeAscToken();
  const appsResp = await ascGet(
    "https://api.appstoreconnect.apple.com/v1/apps?limit=200",
    token
  );

  const appsMap = {};

  for (const app of appsResp.data || []) {
    const appleId = app.id;
    const attrs = app.attributes;
    const slug = SLUG_BY_APPLE_ID[appleId] || attrs.bundleId;

    const [versionsResp, buildsResp] = await Promise.all([
      ascGet(
        `https://api.appstoreconnect.apple.com/v1/apps/${appleId}/appStoreVersions?limit=20`,
        token
      ),
      ascGet(
        `https://api.appstoreconnect.apple.com/v1/builds?filter[app]=${appleId}&sort=-uploadedDate&limit=6&include=preReleaseVersion`,
        token
      ),
    ]);

    const preMap = {};
    for (const inc of buildsResp.included || []) {
      if (inc.type === "preReleaseVersions") preMap[inc.id] = inc.attributes;
    }

    const buildsByPlat = {};
    for (const b of buildsResp.data || []) {
      const ba = b.attributes;
      const prvRel = b.relationships?.preReleaseVersion?.data;
      const prv = prvRel ? preMap[prvRel.id] || {} : {};
      const plat = prv.platform || "IOS";
      buildsByPlat[plat] = buildsByPlat[plat] || [];
      buildsByPlat[plat].push({
        version: prv.version || null,
        build: ba.version || null,
        state: ba.processingState,
        expired: Boolean(ba.expired),
      });
    }

    const versionsByPlat = {};
    for (const v of versionsResp.data || []) {
      const va = v.attributes;
      const plat = va.platform || "IOS";
      versionsByPlat[plat] = versionsByPlat[plat] || [];
      versionsByPlat[plat].push({
        version: va.versionString,
        state: va.appStoreState || va.appVersionState,
      });
    }

    const platforms = {};
    if (versionsByPlat.IOS || buildsByPlat.IOS) {
      platforms.ios = summarizeApplePlatform(
        versionsByPlat.IOS || [],
        buildsByPlat.IOS || [],
        appleId
      );
    }
    if (versionsByPlat.MAC_OS || buildsByPlat.MAC_OS) {
      platforms.macos = summarizeApplePlatform(
        versionsByPlat.MAC_OS || [],
        buildsByPlat.MAC_OS || [],
        appleId
      );
    }
    if (versionsByPlat.VISION_OS || buildsByPlat.VISION_OS) {
      platforms.visionos = summarizeApplePlatform(
        versionsByPlat.VISION_OS || [],
        buildsByPlat.VISION_OS || [],
        appleId
      );
    }

    if (ANDROID_REGISTRY[appleId]) {
      platforms.android = await checkGooglePlay(ANDROID_REGISTRY[appleId]);
    }

    appsMap[slug] = {
      appleId,
      name: attrs.name,
      bundleId: attrs.bundleId,
      platforms,
    };
  }

  // Sort keys deterministically
  const sortedApps = {};
  for (const key of Object.keys(appsMap).sort()) {
    sortedApps[key] = appsMap[key];
  }

  let prevApps = null;
  if (fs.existsSync(OUTPUT_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(OUTPUT_PATH, "utf8"));
      prevApps = prev.apps || null;
    } catch {
      prevApps = null;
    }
  }

  if (prevApps && JSON.stringify(prevApps) === JSON.stringify(sortedApps)) {
    console.log("No store status changes detected. Skipping write.");
    return;
  }

  const nextData = {
    schemaVersion: 1,
    syncedAt: new Date().toISOString(),
    apps: sortedApps,
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(nextData, null, 2) + "\n", "utf8");
  const addedFootsteps = appendAutoFootsteps(prevApps, sortedApps);
  await notifyTelegram(addedFootsteps);
  console.log(
    `Updated ${OUTPUT_PATH} (${Object.keys(sortedApps).length} apps synced, +${addedFootsteps.length} auto footsteps).`
  );
}

main().catch((err) => {
  console.error("Store sync failed:", err.message || err);
  process.exit(1);
});
