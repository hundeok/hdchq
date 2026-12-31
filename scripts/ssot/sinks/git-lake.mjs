import fs from "node:fs";
import path from "node:path";

function upsertJsonl(filePath, records, keyFn) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const map = new Map();
  if (fs.existsSync(filePath)) {
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      try {
        const obj = JSON.parse(line);
        map.set(keyFn(obj), obj);
      } catch {
        // skip malformed line
      }
    }
  }
  for (const rec of records) {
    map.set(keyFn(rec), rec);
  }
  const sorted = [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, v]) => JSON.stringify(v));
  fs.writeFileSync(filePath, sorted.join("\n") + (sorted.length ? "\n" : ""), "utf8");
  return sorted.length;
}

export function writeGitLake(rootDir, { dailyMetrics, revenueEvents, acquisition, campaigns, reviews = [], seoRows = [] }) {
  const base = path.join(rootDir, "data", "telemetry");
  fs.mkdirSync(path.join(base, "daily"), { recursive: true });

  // Group daily metrics by YYYY-MM
  const byMonth = new Map();
  for (const m of dailyMetrics) {
    const ym = m.metric_date.slice(0, 7);
    if (!byMonth.has(ym)) byMonth.set(ym, []);
    byMonth.get(ym).push(m);
  }

  for (const [ym, recs] of byMonth.entries()) {
    upsertJsonl(
      path.join(base, "daily", `${ym}.jsonl`),
      recs,
      (r) => `${r.metric_date}|${r.source}|${r.entity_id}`
    );
  }

  let dailyCount = 0;
  for (const fname of fs.readdirSync(path.join(base, "daily")).filter((f) => f.endsWith(".jsonl"))) {
    dailyCount += fs
      .readFileSync(path.join(base, "daily", fname), "utf8")
      .split(/\r?\n/)
      .filter(Boolean).length;
  }

  const revCount = upsertJsonl(
    path.join(base, "revenue.jsonl"),
    revenueEvents,
    (r) => `${r.event_date}|${r.platform}|${r.sku}|${r.country_code}|${r.device}|${r.event_type}`
  );

  const acqCount = upsertJsonl(
    path.join(base, "acquisition.jsonl"),
    acquisition,
    (r) => `${r.metric_date}|${r.entity_id}|${r.source_medium}`
  );

  const campCount = upsertJsonl(
    path.join(base, "campaigns.jsonl"),
    campaigns,
    (r) => r.id
  );

  const reviewCount = upsertJsonl(
    path.join(base, "reviews.jsonl"),
    reviews,
    (r) => r.id
  );

  const seoCount = upsertJsonl(
    path.join(base, "seo.jsonl"),
    seoRows,
    (r) => `${r.metric_date}|${r.site_url}|${r.query}`
  );

  const summary = {
    schemaVersion: 2,
    updatedAt: new Date().toISOString(),
    totals: {
      dailyMetricRows: dailyCount,
      revenueRows: revCount,
      acquisitionRows: acqCount,
      campaignRows: campCount,
      reviewRows: reviewCount,
      seoRows: seoCount,
    },
  };
  fs.writeFileSync(path.join(base, "latest.json"), JSON.stringify(summary, null, 2) + "\n", "utf8");
  return summary;
}
