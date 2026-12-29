async function postgrestUpsert(baseUrl, serviceKey, table, rows, onConflict) {
  if (!rows || rows.length === 0) return { table, count: 0 };
  const url = `${baseUrl}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Supabase upsert ${table} HTTP ${res.status}: ${err.slice(0, 200)}`);
  }
  return { table, count: rows.length };
}

export async function writeSupabaseSink({ dailyMetrics, revenueEvents, acquisition, campaigns }) {
  const baseUrl = process.env.SSOT_SUPABASE_URL;
  const serviceKey = process.env.SSOT_SUPABASE_SERVICE_KEY;
  if (!baseUrl || !serviceKey) {
    return { skipped: "SSOT_SUPABASE_URL or SSOT_SUPABASE_SERVICE_KEY not set" };
  }

  const results = await Promise.all([
    postgrestUpsert(baseUrl, serviceKey, "hdc_ssot_daily_metrics", dailyMetrics, "metric_date,source,entity_id"),
    postgrestUpsert(baseUrl, serviceKey, "hdc_ssot_revenue_events", revenueEvents, "event_date,platform,sku,country_code,device,event_type"),
    postgrestUpsert(baseUrl, serviceKey, "hdc_ssot_acquisition", acquisition, "metric_date,entity_id,source_medium"),
    postgrestUpsert(baseUrl, serviceKey, "hdc_ssot_campaigns", campaigns, "id"),
  ]);

  return { synced: results };
}
