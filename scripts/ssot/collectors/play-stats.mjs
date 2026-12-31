import crypto from "node:crypto";
import fs from "node:fs";
import zlib from "node:zlib";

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

const PKG_TO_SLUG = Object.fromEntries(PLAY_APPS.map((a) => [a.pkg, a.slug]));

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

function unzipFirstFile(buf) {
  if (buf.length < 30 || buf.readUInt32LE(0) !== 0x04034b50) return "";
  const compMethod = buf.readUInt16LE(8);
  const compSize = buf.readUInt32LE(18);
  const nameLen = buf.readUInt16LE(26);
  const extraLen = buf.readUInt16LE(28);
  const start = 30 + nameLen + extraLen;
  const slice = compSize > 0 ? buf.subarray(start, start + compSize) : buf.subarray(start);
  const out = compMethod === 8 ? zlib.inflateRawSync(slice) : slice;
  return decodeCsvBuffer(out);
}

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseMoney(str) {
  return Number(String(str || "0").replace(/,/g, "")) || 0;
}

function monthsInRange(startDate, endDate) {
  const set = new Set([startDate.slice(0, 7).replace("-", ""), endDate.slice(0, 7).replace("-", "")]);
  return [...set];
}

export async function collectPlayStats(startDate, endDate) {
  const sa = loadServiceAccount();
  if (!sa) return { dailyMetrics: [], revenueEvents: [], skipped: "Missing GCP SA" };
  const token = await getToken(sa);
  if (!token) return { dailyMetrics: [], revenueEvents: [], skipped: "GCS OAuth failed" };

  const months = monthsInRange(startDate, endDate);
  const metricMap = new Map();
  const revMap = new Map();

  // 1. Daily installs & active devices CSVs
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

          const headers = parseCsvLine(lines[0]);
          const idxDate = headers.indexOf("Date");
          const idxInstalls = headers.indexOf("Daily Device Installs");
          const idxUninstalls = headers.indexOf("Daily Device Uninstalls");
          const idxUpgrades = headers.indexOf("Daily Device Upgrades");
          const idxActive = headers.indexOf("Active Device Installs");

          for (let i = 1; i < lines.length; i++) {
            const cols = parseCsvLine(lines[i]);
            const ymd = cols[idxDate] || "";
            if (!ymd || ymd < startDate || ymd > endDate) continue;
            const installs = Number(cols[idxInstalls] || 0);
            const uninstalls = Number(cols[idxUninstalls] || 0);
            const upgrades = Number(cols[idxUpgrades] || 0);
            const activeDevices = Number(cols[idxActive] || 0);

            metricMap.set(`${ymd}|google_play|${app.slug}`, {
              metric_date: ymd,
              source: "google_play",
              entity_id: app.slug,
              entity_type: "app",
              active_users: activeDevices,
              downloads: installs,
              updates: upgrades,
              revenue_krw: 0,
              revenue_usd: 0,
              meta: {
                package: app.pkg,
                active_device_installs: activeDevices,
                daily_uninstalls: uninstalls,
              },
            });
          }
        } catch {
          // ignore
        }
      }
    })
  );

  // 2. Monthly Android Sales / Subscription Revenue ZIPs (sales/salesreport_YYYYMM.zip)
  for (const ym of months) {
    try {
      const obj = encodeURIComponent(`sales/salesreport_${ym}.zip`);
      const res = await fetch(
        `https://storage.googleapis.com/storage/v1/b/${PLAY_BUCKET}/o/${obj}?alt=media`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) continue;
      const txt = unzipFirstFile(Buffer.from(await res.arrayBuffer()));
      const lines = txt.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) continue;

      const headers = parseCsvLine(lines[0]);
      const idx = (name) => headers.indexOf(name);
      const iDate = idx("Order Charged Date");
      const iStatus = idx("Financial Status");
      const iDevice = idx("Device Model");
      const iTitle = idx("Product Title");
      const iPkg = idx("Package ID");
      const iType = idx("Product Type");
      const iSku = idx("SKU ID");
      const iCur = idx("Currency of Sale");
      const iItemPrice = idx("Item Price");
      const iCharged = idx("Charged Amount");
      const iCountry = idx("Country of Buyer");
      const iOrder = idx("Order Number");

      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const ymd = cols[iDate] || "";
        const status = cols[iStatus] || "";
        if (!ymd || ymd < startDate || ymd > endDate || status !== "Charged") continue;

        const pkg = cols[iPkg] || "";
        const slug = PKG_TO_SLUG[pkg] || pkg;
        const sku = cols[iSku] || slug;
        const cur = cols[iCur] || "";
        const itemPrice = parseMoney(cols[iItemPrice]);
        const charged = parseMoney(cols[iCharged]);
        // Google Play 15% service fee tier (first $1M eligible): ~85% proceeds on ex-tax item price
        const estProceeds = Number((itemPrice * 0.85).toFixed(2));
        const country = cols[iCountry] || "";
        const device = cols[iDevice] || "Android";
        const eventType = cols[iType] || "Subscription";

        const rKey = `${ymd}|google_play|${sku}|${country}|${device}|${eventType}`;
        const prevRev = revMap.get(rKey);
        if (prevRev) {
          prevRev.units += 1;
          prevRev.developer_proceeds = Number((prevRev.developer_proceeds + estProceeds).toFixed(2));
        } else {
          revMap.set(rKey, {
            event_date: ymd,
            platform: "google_play",
            app_name: slug,
            sku,
            product_title: cols[iTitle] || sku,
            event_type: eventType,
            period: "",
            country_code: country,
            device,
            units: 1,
            customer_price: charged,
            customer_currency: cur,
            developer_proceeds: estProceeds,
            proceeds_currency: cur,
            meta: { order_number: cols[iOrder] || "", item_price_ex_tax: itemPrice },
          });
        }

        const mKey = `${ymd}|google_play|${slug}`;
        if (!metricMap.has(mKey)) {
          metricMap.set(mKey, {
            metric_date: ymd,
            source: "google_play",
            entity_id: slug,
            entity_type: "app",
            active_users: 0,
            downloads: 0,
            updates: 0,
            revenue_krw: 0,
            revenue_usd: 0,
            meta: { package: pkg },
          });
        }
        const m = metricMap.get(mKey);
        if (cur === "KRW") m.revenue_krw += estProceeds;
        else if (cur === "USD") m.revenue_usd += estProceeds;
      }
    } catch {
      // ignore missing/unreadable sales zip
    }
  }

  return {
    dailyMetrics: [...metricMap.values()],
    revenueEvents: [...revMap.values()],
  };
}
