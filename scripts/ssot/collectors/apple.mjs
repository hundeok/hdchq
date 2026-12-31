import crypto from "node:crypto";
import fs from "node:fs";
import zlib from "node:zlib";

const DOWNLOAD_TYPES = new Set(["1", "1F", "1T", "F1", "1-B", "1E", "1EP", "1EU"]);
const UPDATE_TYPES = new Set(["7", "7F", "7T", "F7"]);
const IAP_TYPES = new Set(["IA1", "IA9", "IAY", "IAC", "IA1-M", "IA9-M", "IAY-M"]);

function b64url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function makeAscJwt() {
  const keyId = process.env.ASC_KEY_ID;
  const issuerId = process.env.ASC_ISSUER_ID;
  const key = process.env.ASC_PRIVATE_KEY
    ? process.env.ASC_PRIVATE_KEY.replace(/\\n/g, "\n")
    : process.env.ASC_PRIVATE_KEY_PATH
    ? fs.readFileSync(process.env.ASC_PRIVATE_KEY_PATH, "utf8")
    : null;
  if (!keyId || !issuerId || !key) return null;

  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({ iss: issuerId, iat: now - 30, exp: now + 900, aud: "appstoreconnect-v1" })
  );
  const sig = crypto.sign("sha256", Buffer.from(`${header}.${payload}`), {
    key,
    dsaEncoding: "ieee-p1363",
  });
  return `${header}.${payload}.${b64url(sig)}`;
}

async function fetchDay(jwt, vendorNumber, ymd) {
  const params = new URLSearchParams({
    "filter[frequency]": "DAILY",
    "filter[reportDate]": ymd,
    "filter[reportSubType]": "SUMMARY",
    "filter[reportType]": "SALES",
    "filter[vendorNumber]": vendorNumber,
    "filter[version]": "1_1",
  });
  const res = await fetch(
    `https://api.appstoreconnect.apple.com/v1/salesReports?${params.toString()}`,
    { headers: { Authorization: `Bearer ${jwt}`, Accept: "application/a-gzip" } }
  );
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`ASC ${ymd} HTTP ${res.status}`);
  const tsv = zlib.gunzipSync(Buffer.from(await res.arrayBuffer())).toString("utf8");
  const lines = tsv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = lines[0].split("\t").map((h) => h.trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split("\t");
    const row = { _date: ymd };
    for (let j = 0; j < headers.length; j++) row[headers[j]] = (cols[j] ?? "").trim();
    rows.push(row);
  }
  return rows;
}

function slugifyApp(title, sku) {
  const s = (sku || title || "").toLowerCase();
  if (s.includes("hypechimp")) return "hypechimp";
  if (s.includes("heureka")) return "heureka";
  if (s.includes("feedx")) return "feedx";
  if (s.includes("zoomair") || s.includes("zoom_air")) return "zoomair";
  if (s.includes("arxiv")) return "arxiv";
  if (s.includes("antfolio")) return "antfolio";
  if (s.includes("noonchit")) return "noonchit";
  if (s.includes("tickjack")) return "tickjack";
  if (s.includes("tradesniper")) return "tradesniper";
  return (sku || title || "unknown").toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export async function collectApple(dates) {
  const vendorNumber = process.env.ASC_VENDOR_NUMBER;
  const jwt = makeAscJwt();
  if (!jwt || !vendorNumber) {
    return { dailyMetrics: [], revenueEvents: [], skipped: "Missing ASC env vars" };
  }

  const allRows = [];
  for (let i = 0; i < dates.length; i += 7) {
    const batch = dates.slice(i, i + 7);
    const res = await Promise.all(batch.map((d) => fetchDay(jwt, vendorNumber, d)));
    for (const rows of res) allRows.push(...rows);
  }

  const metricMap = new Map();
  const revMap = new Map();

  for (const r of allRows) {
    const ymd = r._date;
    const ptype = r["Product Type Identifier"];
    const units = Number(r["Units"] || 0);
    const proceeds = Number(r["Developer Proceeds"] || 0);
    const price = Number(r["Customer Price"] || 0);
    const curProceeds = r["Currency of Proceeds"] || r["Customer Currency"] || "";
    const curCustomer = r["Customer Currency"] || "";
    const country = r["Country Code"] || "??";
    const entityId = slugifyApp(r["Title"], r["Parent Identifier"] || r["SKU"]);

    const mKey = `${ymd}|apple_asc|${entityId}`;
    if (!metricMap.has(mKey)) {
      metricMap.set(mKey, {
        metric_date: ymd,
        source: "apple_asc",
        entity_id: entityId,
        entity_type: "app",
        downloads: 0,
        updates: 0,
        revenue_krw: 0,
        revenue_usd: 0,
        meta: { title: r["Title"], countries: {} },
      });
    }
    const m = metricMap.get(mKey);

    if (DOWNLOAD_TYPES.has(ptype) && units > 0) {
      m.downloads += units;
      m.meta.countries[country] = (m.meta.countries[country] || 0) + units;
    } else if (UPDATE_TYPES.has(ptype) && units > 0) {
      m.updates += units;
    }

    if (IAP_TYPES.has(ptype) || proceeds > 0) {
      const totalProceeds = proceeds * Math.max(1, units);
      if (curProceeds === "KRW") m.revenue_krw += totalProceeds;
      else if (curProceeds === "USD") m.revenue_usd += totalProceeds;

      const eventType = r["Subscription"] || "IAP";
      const device = r["Device"] || "";
      const sku = r["SKU"] || entityId;
      const rKey = `${ymd}|apple_asc|${sku}|${country}|${device}|${eventType}`;
      const rowUnits = Math.max(1, units);
      const prevRev = revMap.get(rKey);
      if (prevRev) {
        prevRev.units += rowUnits;
        prevRev.developer_proceeds = Number((prevRev.developer_proceeds + totalProceeds).toFixed(2));
      } else {
        revMap.set(rKey, {
          event_date: ymd,
          platform: "apple_asc",
          app_name: entityId,
          sku,
          product_title: r["Title"] || sku,
          event_type: eventType,
          period: r["Period"] || "",
          country_code: country,
          device,
          units: rowUnits,
          customer_price: price,
          customer_currency: curCustomer,
          developer_proceeds: Number(totalProceeds.toFixed(2)),
          proceeds_currency: curProceeds,
          meta: { proceeds_reason: r["Proceeds Reason"] || "" },
        });
      }
    }
  }

  return {
    dailyMetrics: [...metricMap.values()],
    revenueEvents: [...revMap.values()],
  };
}
