import fs from "node:fs";
import path from "node:path";

export function collectCampaigns(rootDir) {
  const schedPath = path.join(rootDir, "data", "marketing-schedule.json");
  if (!fs.existsSync(schedPath)) return { campaigns: [] };
  const sched = JSON.parse(fs.readFileSync(schedPath, "utf8"));
  const completed = sched.completed || [];

  const campaigns = completed.map((c, idx) => {
    const slug = `${c.date}-${c.channel}-${c.project}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 64);
    const utmMatch = (c.url || "").match(/utm_source=([^&]+)/);
    return {
      id: `${slug}-${idx + 1}`,
      launched_at: c.date,
      channel: c.channel,
      project: c.project,
      status: c.status,
      url: c.url || "",
      utm_source: utmMatch ? utmMatch[1] : c.channel.toLowerCase().split(" ")[0],
      meta: {},
    };
  });

  return { campaigns };
}
