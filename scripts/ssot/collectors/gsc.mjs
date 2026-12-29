import crypto from "node:crypto";
import fs from "node:fs";

const GSC_SITES = [
  "https://hdchq.com/",
  "https://arxiv-ai-blog.vercel.app/",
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
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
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

export async function collectGsc(startDate, endDate) {
  const sa = loadServiceAccount();
  if (!sa) return { seoRows: [], skipped: "Missing GCP SA" };
  const token = await getToken(sa);
  if (!token) return { seoRows: [], skipped: "GSC OAuth failed" };

  const seoRows = [];
  for (const siteUrl of GSC_SITES) {
    try {
      const encoded = encodeURIComponent(siteUrl);
      const res = await fetch(
        `https://searchconsole.googleapis.com/webmasters/v3/sites/${encoded}/searchAnalytics/query`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            startDate,
            endDate,
            dimensions: ["date", "query"],
            rowLimit: 250,
          }),
        }
      );
      if (!res.ok) continue; // 403 until service account is added as GSC user
      const data = await res.json();
      for (const row of data.rows || []) {
        seoRows.push({
          metric_date: row.keys[0],
          site_url: siteUrl,
          query: row.keys[1],
          clicks: Number(row.clicks || 0),
          impressions: Number(row.impressions || 0),
          ctr: Number((row.ctr || 0).toFixed(6)),
          position: Number((row.position || 0).toFixed(2)),
        });
      }
    } catch {
      // ignore per-site errors
    }
  }

  return { seoRows };
}
