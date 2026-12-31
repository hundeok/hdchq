import crypto from "node:crypto";
import fs from "node:fs";

const PLAY_PACKAGES = [
  { pkg: "com.hundeok.feedx", slug: "feedx" },
  { pkg: "com.hundeok.hypechimp", slug: "hypechimp" },
  { pkg: "com.hundeok.noonchit", slug: "noonchit" },
  { pkg: "com.hundeok.antfolio", slug: "antfolio" },
  { pkg: "com.hundeok.tickjack", slug: "tickjack" },
  { pkg: "com.hundeok.zoom_air_gemini", slug: "zoomair" },
  { pkg: "com.hundeok.arxivdesk", slug: "arxiv" },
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
      scope: "https://www.googleapis.com/auth/androidpublisher",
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

export async function collectPlayReviews() {
  const sa = loadServiceAccount();
  if (!sa) return { reviews: [], skipped: "Missing GCP SA" };
  const token = await getToken(sa);
  if (!token) return { reviews: [], skipped: "Play OAuth failed" };

  const reviews = [];
  await Promise.all(
    PLAY_PACKAGES.map(async (app) => {
      try {
        const res = await fetch(
          `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${app.pkg}/reviews?maxResults=20`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) return; // 403 until service account is invited in Play Console
        const data = await res.json();
        for (const item of data.reviews || []) {
          const uc = item.comments?.[0]?.userComment || {};
          const sec = Number(uc.lastModified?.seconds || 0);
          reviews.push({
            id: `play:${item.reviewId}`,
            platform: "google_play",
            app_slug: app.slug,
            rating: Number(uc.starRating || 0),
            title: "",
            body: (uc.text || "").trim(),
            reviewer: item.authorName || "",
            territory: uc.reviewerLanguage || "",
            reviewed_at: sec ? new Date(sec * 1000).toISOString() : new Date().toISOString(),
          });
        }
      } catch {
        // ignore
      }
    })
  );

  return { reviews };
}
