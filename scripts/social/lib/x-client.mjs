import crypto from "node:crypto";

function percentEncode(str) {
  return encodeURIComponent(String(str)).replace(
    /[!'()*]/g,
    (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()
  );
}

function buildOAuth1Header({ method, url, consumerKey, consumerSecret, token, tokenSecret }) {
  const oauthParams = {
    oauth_consumer_key: consumerKey,
    oauth_nonce: crypto.randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: String(Math.floor(Date.now() / 1000)),
    oauth_token: token,
    oauth_version: "1.0",
  };

  const parsedUrl = new URL(url);
  const baseUrl = `${parsedUrl.origin}${parsedUrl.pathname}`;
  const allParams = new Map();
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
    method.toUpperCase(),
    percentEncode(baseUrl),
    percentEncode(paramString),
  ].join("&");

  const signingKey = `${percentEncode(consumerSecret)}&${percentEncode(tokenSecret)}`;
  const signature = crypto
    .createHmac("sha1", signingKey)
    .update(signatureBase)
    .digest("base64");

  oauthParams.oauth_signature = signature;

  const headerParts = Object.keys(oauthParams)
    .sort()
    .map((k) => `${percentEncode(k)}="${percentEncode(oauthParams[k])}"`)
    .join(", ");

  return `OAuth ${headerParts}`;
}

export function isXConfigured(env = process.env) {
  return Boolean(
    env.X_API_KEY &&
      env.X_API_SECRET &&
      env.X_ACCESS_TOKEN &&
      env.X_ACCESS_SECRET
  );
}

export async function publishXPost(text, { replyToId = null, env = process.env } = {}) {
  if (!isXConfigured(env)) {
    throw new Error("X API v2 credentials not configured (X_API_KEY/SECRET + X_ACCESS_TOKEN/SECRET)");
  }

  const url = "https://api.x.com/2/tweets";
  const body = replyToId
    ? { text, reply: { in_reply_to_tweet_id: String(replyToId) } }
    : { text };

  const authHeader = buildOAuth1Header({
    method: "POST",
    url,
    consumerKey: env.X_API_KEY.trim(),
    consumerSecret: env.X_API_SECRET.trim(),
    token: env.X_ACCESS_TOKEN.trim(),
    tokenSecret: env.X_ACCESS_SECRET.trim(),
  });

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const raw = await res.text();
  if (!res.ok) {
    throw new Error(`X API HTTP ${res.status}: ${raw.slice(0, 300)}`);
  }

  const json = JSON.parse(raw);
  const id = json?.data?.id;
  if (!id) {
    throw new Error(`X API missing tweet id: ${raw.slice(0, 200)}`);
  }
  return {
    id,
    url: `https://x.com/i/web/status/${id}`,
  };
}

export async function publishXThread(posts, { env = process.env } = {}) {
  const results = [];
  let prevId = null;
  for (const text of posts) {
    const res = await publishXPost(text, { replyToId: prevId, env });
    results.push(res);
    prevId = res.id;
  }
  return results;
}
