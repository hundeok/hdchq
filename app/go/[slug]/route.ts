import { NextRequest, NextResponse } from "next/server";
import { GO_DESTINATIONS } from "@/data/apps";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const target = GO_DESTINATIONS[slug.toLowerCase()];

  if (!target) {
    return NextResponse.redirect(new URL("/", request.url), 307);
  }

  const dest = new URL(target);
  const src = request.nextUrl.searchParams.get("src");
  const campaign = request.nextUrl.searchParams.get("c");

  if (!dest.hostname.includes("apps.apple.com")) {
    if (src && !dest.searchParams.has("utm_source")) {
      dest.searchParams.set("utm_source", src);
    }
    if (campaign && !dest.searchParams.has("utm_campaign")) {
      dest.searchParams.set("utm_campaign", campaign);
    }
  }

  return NextResponse.redirect(dest, 307);
}
