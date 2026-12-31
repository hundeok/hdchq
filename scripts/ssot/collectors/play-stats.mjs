import crypto from "node:crypto";
import fs from "node:fs";

const PLAY_BUCKET = "pubsite_prod_9027958054642068341";
const PLAY_APPS = [
  { pkg: "com.hundeok.feedx", slug: "feedx", name: "FeedX" },
  { pkg: "com.hundeok.hypechimp", slug: "hypechimp", name: "HypeChimp" },
  { pkg: "com.hundeok.noonchit", slug: "noonchit", name: "Noonchit" },
  { pkg: "com.hundeok.antfolio", slug: "antfolio", name: "Antfolio" },
  { pkg: "com.hundeok.tickjack", slug: "tickjack", name: "TickJack" },
  { pkg: "com.hundeok.zoom_air_gemini", slug: "zoomair", name: "Zoom Air" },
  { pkg: "com.hundeok.arxivdesk", slug: "arxiv", name: "ArXiv Desk" },
];

function b64url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function loadServiceAccount() {
  if (process.env.GA4_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.GA4_SERVICE_ACCOUNT_JSON);
  }
  if (process.env.GA4_SERVICE_ACCOUNT_PATH) {
    return JSON.parse(fs.readFileSync(process.env.GA4_SERVICE_ACCOUNT_PATH, "utf8"));
  }
  return null;
}

async function getToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/devstorage.read_only",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );
  const sig = crypto.sign("RSA-SHA256", Buffer.from(`${header}.${payload}`), sa.private_key);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${payload}.${b64url(sig)}`,
    }),
  });
  if (!res.ok) return null;
  return (await res.json()).access_token;
}

function decodeCsvBuffer(buf) {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return buf.slice(2).toString("utf16le");
  }
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return buf.slice(3).toString("utf8");
  }
  return buf.toString("utf8");
}

function monthsInRange(startDate, endDate) {
  const set = new Set([startDate.slice(0, 7).replace("-", ""), endDate.slice(0, 7).replace("-", "")]);
  return [...set];
}

export async function collectPlayStats(startDate, endDate) {
  const sa = loadServiceAccount();
  if (!sa) return { dailyMetrics: [], skipped: "Missing GCP SA" };
  const token = await getToken(sa);
  if (!token) return { dailyMetrics: [], skipped: "GCS OAuth failed" };

  const months = monthsInRange(startDate, endDate);
  const dailyMetrics = [];

  await Promise.all(
    PLAY_APPS.map(async (app) => {
      for (const ym of months) {
        try {
          const obj = encodeURIComponent(`stats/installs/installs_${app.pkg}_${ym}_overview.csv`);
          const res = await fetch(
            `https://storage.googleapis.com/storage/v1/b/${PLAY_BUCKET}/o/${obj}?alt=media`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          if (!res.ok) continue;
          const txt = decodeCsvBuffer(Buffer.from(await res.arrayBuffer()));
          const lines = txt.split(/\r?\n/).filter((l) => l.trim().length > 0);
          if (lines.length < 2) continue;

          const headers = lines[0].split(",").map((h) => h.trim());
          const idxDate = headers.indexOf("Date");
          const idxInstalls = headers.indexOf("Daily Device Installs");
          const idxUninstalls = headers.indexOf("Daily Device Uninstalls");
          const idxUpgrades = headers.indexOf("Daily Device Upgrades");
          const idxActive = headers.indexOf("Active Device Installs");

          for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(",");
            const ymd = (cols[idxDate] || "").trim();
            if (!ymd || ymd < startDate || ymd > endDate) continue;
            const installs = Number(cols[idxInstalls] || 0);
            const uninstalls = Number(cols[idxUninstalls] || 0);
            const upgrades = Number(cols[idxUpgrades] || 0);
            const activeDevices = Number(cols[idxActive] || 0);

            dailyMetrics.push({
              metric_date: ymd,
              source: "google_play",
              entity_id: app.slug,
              entity_type: "app",
              active_users: activeDevices,
              downloads: installs,
              updates: upgrades,
              meta: {
                package: app.pkg,
                active_device_installs: activeDevices,
                daily_uninstalls: uninstalls,
              },
            });
          }
        } catch {
          // ignore per-app transient errors
        }
      }
    })
  );

  return { dailyMetrics };
}
