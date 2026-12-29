import crypto from "node:crypto";
import fs from "node:fs";

const GA4_PROPERTIES = [
  { id: "571514574", entityId: "hdchq.com", entityType: "web" },
  { id: "546691773", entityId: "arxiv-blog", entityType: "web" },
  { id: "510065916", entityId: "hypechimp", entityType: "app" },
  { id: "489538749", entityId: "noonchit", entityType: "app" },
  { id: "504603181", entityId: "antfolio", entityType: "app" },
  { id: "535255243", entityId: "tickjack", entityType: "app" },
  { id: "548092691", entityId: "zoomair", entityType: "app" },
  { id: "510619796", entityId: "kwhale", entityType: "app" },
  { id: "504468443", entityId: "tradingjournal", entityType: "app" },
  { id: "487265233", entityId: "coindetector", entityType: "app" },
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

async function getAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/analytics.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );
  const sig = crypto.sign("RSA-SHA256", Buffer.from(`${header}.${payload}`), sa.private_key);
  const assertion = `${header}.${payload}.${b64url(sig)}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!res.ok) throw new Error(`GA4 OAuth HTTP ${res.status}`);
  return (await res.json()).access_token;
}

async function runReport(token, propId, body) {
  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${propId}:runReport`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );
  if (!res.ok) return null;
  return res.json();
}

function fmtGaDate(yyyymmdd) {
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

export async function collectGa4(startDate, endDate) {
  const sa = loadServiceAccount();
  if (!sa) return { dailyMetrics: [], acquisition: [], skipped: "Missing GA4 SA" };

  const token = await getAccessToken(sa);
  const dailyMetrics = [];
  const acquisition = [];

  await Promise.all(
    GA4_PROPERTIES.map(async (prop) => {
      const dailyRes = await runReport(token, prop.id, {
        dateRanges: [{ startDate, endDate }],
        dimensions: [{ name: "date" }],
        metrics: [
          { name: "activeUsers" },
          { name: "newUsers" },
          { name: "screenPageViews" },
          { name: "eventCount" },
          { name: "averageSessionDuration" },
          { name: "engagementRate" },
        ],
      });

      for (const row of dailyRes?.rows || []) {
        const ymd = fmtGaDate(row.dimensionValues[0].value);
        const vals = row.metricValues.map((m) => Number(m.value || 0));
        dailyMetrics.push({
          metric_date: ymd,
          source: "ga4",
          entity_id: prop.entityId,
          entity_type: prop.entityType,
          active_users: vals[0],
          new_users: vals[1],
          views: vals[2],
          events: vals[3],
          avg_session_sec: Number(vals[4].toFixed(2)),
          engagement_rate: Number(vals[5].toFixed(4)),
          meta: { ga4_property_id: prop.id },
        });
      }

      // Acquisition channel attribution for web properties
      if (prop.entityType === "web") {
        const acqRes = await runReport(token, prop.id, {
          dateRanges: [{ startDate, endDate }],
          dimensions: [{ name: "date" }, { name: "sessionSourceMedium" }],
          metrics: [{ name: "sessions" }, { name: "activeUsers" }],
          limit: 200,
        });

        for (const row of acqRes?.rows || []) {
          acquisition.push({
            metric_date: fmtGaDate(row.dimensionValues[0].value),
            entity_id: prop.entityId,
            source_medium: row.dimensionValues[1].value,
            sessions: Number(row.metricValues[0].value || 0),
            active_users: Number(row.metricValues[1].value || 0),
          });
        }
      }
    })
  );

  return { dailyMetrics, acquisition };
}
