import crypto from "node:crypto";
import fs from "node:fs";

const APPLE_APPS = [
  { id: "6843999290", slug: "arxiv" },
  { id: "6844007448", slug: "zoomair" },
  { id: "6849515806", slug: "heureka" },
  { id: "6843986331", slug: "feedx" },
  { id: "6842867488", slug: "tradesniper" },
  { id: "6746411569", slug: "noonchit" },
  { id: "6793008584", slug: "tickjack" },
  { id: "6752892146", slug: "antfolio" },
  { id: "6753946634", slug: "hypechimp" },
];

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

export async function collectAppleReviews() {
  const jwt = makeAscJwt();
  if (!jwt) return { reviews: [], skipped: "Missing ASC credentials" };

  const reviews = [];
  await Promise.all(
    APPLE_APPS.map(async (app) => {
      try {
        const res = await fetch(
          `https://api.appstoreconnect.apple.com/v1/apps/${app.id}/customerReviews?limit=20&sort=-createdDate`,
          { headers: { Authorization: `Bearer ${jwt}` } }
        );
        if (!res.ok) return;
        const data = await res.json();
        for (const item of data.data || []) {
          const a = item.attributes || {};
          reviews.push({
            id: `apple:${item.id}`,
            platform: "apple_asc",
            app_slug: app.slug,
            rating: Number(a.rating || 0),
            title: a.title || "",
            body: a.body || "",
            reviewer: a.reviewerNickname || "",
            territory: a.territory || "",
            reviewed_at: a.createdDate || new Date().toISOString(),
          });
        }
      } catch {
        // ignore per-app transient errors
      }
    })
  );

  return { reviews };
}
