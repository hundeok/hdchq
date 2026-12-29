const REPOS = [
  { owner: "hundeok", repo: "hdc-typeface", entityId: "hdc-typeface" },
  { owner: "hundeok", repo: "hdchq", entityId: "hdchq-repo" },
];

export async function collectGithub(todayYmd) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "hdc-ssot-collector",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const dailyMetrics = [];
  for (const item of REPOS) {
    try {
      const res = await fetch(`https://api.github.com/repos/${item.owner}/${item.repo}`, {
        headers,
      });
      if (!res.ok) continue;
      const d = await res.json();
      dailyMetrics.push({
        metric_date: todayYmd,
        source: "github",
        entity_id: item.entityId,
        entity_type: "repo",
        stars: Number(d.stargazers_count || 0),
        forks: Number(d.forks_count || 0),
        meta: {
          open_issues: Number(d.open_issues_count || 0),
          watchers: Number(d.subscribers_count || 0),
        },
      });
    } catch {
      // ignore transient github errors
    }
  }
  return { dailyMetrics };
}
