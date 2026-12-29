function normalizeDailyMetric(r) {
  return {
    metric_date: r.metric_date,
    source: r.source,
    entity_id: r.entity_id,
    entity_type: r.entity_type,
    active_users: r.active_users ?? 0,
    new_users: r.new_users ?? 0,
    views: r.views ?? 0,
    events: r.events ?? 0,
    downloads: r.downloads ?? 0,
    updates: r.updates ?? 0,
    revenue_krw: r.revenue_krw ?? 0,
    revenue_usd: r.revenue_usd ?? 0,
    avg_session_sec: r.avg_session_sec ?? 0,
    engagement_rate: r.engagement_rate ?? 0,
    stars: r.stars ?? 0,
    forks: r.forks ?? 0,
    meta: r.meta ?? {},
  };
}

async function postgrestUpsert(baseUrl, serviceKey, table, rows, onConflict) {
  if (!rows || rows.length === 0) return { table, count: 0 };
  const url = `${baseUrl}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`;
  const headers = {
    apikey: serviceKey,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=minimal",
  };
  if (!serviceKey.startsWith("sb_")) {
    headers.Authorization = `Bearer ${serviceKey}`;
  }
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Supabase upsert ${table} HTTP ${res.status}: ${err.slice(0, 200)}`);
  }
  return { table, count: rows.length };
}

export async function writeSupabaseSink({ dailyMetrics, revenueEvents, acquisition, campaigns, reviews = [], seoRows = [] }) {
  const baseUrl = process.env.SSOT_SUPABASE_URL;
  const serviceKey = process.env.SSOT_SUPABASE_SERVICE_KEY;
  if (!baseUrl || !serviceKey) {
    return { skipped: "SSOT_SUPABASE_URL or SSOT_SUPABASE_SERVICE_KEY not set" };
  }

  const normalizedDaily = (dailyMetrics || []).map(normalizeDailyMetric);

  const results = await Promise.all([
    postgrestUpsert(baseUrl, serviceKey, "hdc_ssot_daily_metrics", normalizedDaily, "metric_date,source,entity_id"),
    postgrestUpsert(baseUrl, serviceKey, "hdc_ssot_revenue_events", revenueEvents, "event_date,platform,sku,country_code,device,event_type"),
    postgrestUpsert(baseUrl, serviceKey, "hdc_ssot_acquisition", acquisition, "metric_date,entity_id,source_medium"),
    postgrestUpsert(baseUrl, serviceKey, "hdc_ssot_campaigns", campaigns, "id"),
    postgrestUpsert(baseUrl, serviceKey, "hdc_ssot_reviews", reviews, "id"),
    postgrestUpsert(baseUrl, serviceKey, "hdc_ssot_seo", seoRows, "metric_date,site_url,query"),
  ]);

  return { synced: results };
}
