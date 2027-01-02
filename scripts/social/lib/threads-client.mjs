const GRAPH_BASE = "https://graph.threads.net/v1.0";

export function isThreadsConfigured(env = process.env) {
  return Boolean(env.THREADS_USER_ID && env.THREADS_ACCESS_TOKEN);
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function publishThreadsPost(text, { replyToId = null, env = process.env } = {}) {
  if (!isThreadsConfigured(env)) {
    throw new Error("Threads API credentials not configured (THREADS_USER_ID + THREADS_ACCESS_TOKEN)");
  }

  const userId = env.THREADS_USER_ID.trim();
  const accessToken = env.THREADS_ACCESS_TOKEN.trim();

  // Step 1: Create TEXT media container
  const createParams = new URLSearchParams({
    media_type: "TEXT",
    text,
    access_token: accessToken,
  });
  if (replyToId) {
    createParams.set("reply_to_id", String(replyToId));
  }

  const createRes = await fetch(`${GRAPH_BASE}/${encodeURIComponent(userId)}/threads`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: createParams.toString(),
  });
  const createRaw = await createRes.text();
  if (!createRes.ok) {
    throw new Error(`Threads create HTTP ${createRes.status}: ${createRaw.slice(0, 300)}`);
  }
  const creationId = JSON.parse(createRaw)?.id;
  if (!creationId) {
    throw new Error(`Threads create missing container id: ${createRaw.slice(0, 200)}`);
  }

  // Wait briefly for container processing
  await sleep(2500);

  // Step 2: Publish container
  const pubParams = new URLSearchParams({
    creation_id: creationId,
    access_token: accessToken,
  });
  const pubRes = await fetch(`${GRAPH_BASE}/${encodeURIComponent(userId)}/threads_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: pubParams.toString(),
  });
  const pubRaw = await pubRes.text();
  if (!pubRes.ok) {
    throw new Error(`Threads publish HTTP ${pubRes.status}: ${pubRaw.slice(0, 300)}`);
  }
  const postId = JSON.parse(pubRaw)?.id;
  if (!postId) {
    throw new Error(`Threads publish missing post id: ${pubRaw.slice(0, 200)}`);
  }

  // Fetch permalink if available (best effort)
  let permalink = `https://www.threads.com/@hdc.hq`;
  try {
    const metaRes = await fetch(
      `${GRAPH_BASE}/${encodeURIComponent(postId)}?fields=permalink&access_token=${encodeURIComponent(accessToken)}`
    );
    if (metaRes.ok) {
      const meta = await metaRes.json();
      if (meta?.permalink) permalink = meta.permalink;
    }
  } catch {
    // fallback to profile URL
  }

  return { id: postId, url: permalink };
}

export async function publishThreadsThread(posts, { env = process.env } = {}) {
  const results = [];
  let prevId = null;
  for (const text of posts) {
    const res = await publishThreadsPost(text, { replyToId: prevId, env });
    results.push(res);
    prevId = res.id;
  }
  return results;
}
