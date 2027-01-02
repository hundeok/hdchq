import crypto from "node:crypto";

function percentEncode(str: string): string {
  return encodeURIComponent(String(str)).replace(
    /[!'()*]/g,
    (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()
  );
}

function buildOAuth1Header(params: {
  method: string;
  url: string;
  consumerKey: string;
  consumerSecret: string;
  token: string;
  tokenSecret: string;
}): string {
  const oauthParams: Record<string, string> = {
    oauth_consumer_key: params.consumerKey,
    oauth_nonce: crypto.randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: String(Math.floor(Date.now() / 1000)),
    oauth_token: params.token,
    oauth_version: "1.0",
  };

  const parsedUrl = new URL(params.url);
  const baseUrl = `${parsedUrl.origin}${parsedUrl.pathname}`;
  const allParams = new Map<string, string>();
  for (const [k, v] of parsedUrl.searchParams.entries()) {
    allParams.set(percentEncode(k), percentEncode(v));
  }
  for (const [k, v] of Object.entries(oauthParams)) {
    allParams.set(percentEncode(k), percentEncode(v));
  }

  const paramString = [...allParams.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

  const signatureBase = [
    params.method.toUpperCase(),
    percentEncode(baseUrl),
    percentEncode(paramString),
  ].join("&");

  const signingKey = `${percentEncode(params.consumerSecret)}&${percentEncode(params.tokenSecret)}`;
  oauthParams.oauth_signature = crypto
    .createHmac("sha1", signingKey)
    .update(signatureBase)
    .digest("base64");

  return (
    "OAuth " +
    Object.keys(oauthParams)
      .sort()
      .map((k) => `${percentEncode(k)}="${percentEncode(oauthParams[k])}"`)
      .join(", ")
  );
}

export function isXConfigured(): boolean {
  return Boolean(
    process.env.X_API_KEY &&
      process.env.X_API_SECRET &&
      process.env.X_ACCESS_TOKEN &&
      process.env.X_ACCESS_SECRET
  );
}

export function isThreadsConfigured(): boolean {
  return Boolean(process.env.THREADS_USER_ID && process.env.THREADS_ACCESS_TOKEN);
}

export async function publishToX(text: string): Promise<{ id: string; url: string }> {
  if (!isXConfigured()) {
    throw new Error("X API 키가 아직 설정되지 않았습니다 (X_API_KEY/SECRET + X_ACCESS_TOKEN/SECRET).");
  }
  const url = "https://api.x.com/2/tweets";
  const authHeader = buildOAuth1Header({
    method: "POST",
    url,
    consumerKey: process.env.X_API_KEY!.trim(),
    consumerSecret: process.env.X_API_SECRET!.trim(),
    token: process.env.X_ACCESS_TOKEN!.trim(),
    tokenSecret: process.env.X_ACCESS_SECRET!.trim(),
  });

  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: authHeader, "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  const raw = await res.text();
  if (!res.ok) throw new Error(`X API HTTP ${res.status}: ${raw.slice(0, 240)}`);
  const id = JSON.parse(raw)?.data?.id;
  if (!id) throw new Error("X API 응답에 tweet id가 없습니다.");
  return { id, url: `https://x.com/i/web/status/${id}` };
}

export async function publishToThreads(text: string): Promise<{ id: string; url: string }> {
  if (!isThreadsConfigured()) {
    throw new Error("Threads API 토큰이 아직 설정되지 않았습니다 (THREADS_USER_ID + THREADS_ACCESS_TOKEN).");
  }
  const userId = process.env.THREADS_USER_ID!.trim();
  const accessToken = process.env.THREADS_ACCESS_TOKEN!.trim();
  const base = "https://graph.threads.net/v1.0";

  const createRes = await fetch(`${base}/${encodeURIComponent(userId)}/threads`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      media_type: "TEXT",
      text,
      access_token: accessToken,
    }).toString(),
  });
  const createRaw = await createRes.text();
  if (!createRes.ok) throw new Error(`Threads create HTTP ${createRes.status}: ${createRaw.slice(0, 240)}`);
  const creationId = JSON.parse(createRaw)?.id;
  if (!creationId) throw new Error("Threads container id가 없습니다.");

  await new Promise((r) => setTimeout(r, 2000));

  const pubRes = await fetch(`${base}/${encodeURIComponent(userId)}/threads_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      creation_id: creationId,
      access_token: accessToken,
    }).toString(),
  });
  const pubRaw = await pubRes.text();
  if (!pubRes.ok) throw new Error(`Threads publish HTTP ${pubRes.status}: ${pubRaw.slice(0, 240)}`);
  const postId = JSON.parse(pubRaw)?.id;
  if (!postId) throw new Error("Threads post id가 없습니다.");

  let permalink = "https://www.threads.com/@hdc.hq";
  try {
    const metaRes = await fetch(
      `${base}/${encodeURIComponent(postId)}?fields=permalink&access_token=${encodeURIComponent(accessToken)}`
    );
    if (metaRes.ok) {
      const meta = await metaRes.json();
      if (meta?.permalink) permalink = meta.permalink;
    }
  } catch {
    // fallback
  }
  return { id: postId, url: permalink };
}
