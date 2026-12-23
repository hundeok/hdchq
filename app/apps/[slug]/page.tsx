import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FLAGSHIP_APPS, getAppBySlug } from "@/data/apps";
import { AppDetailClient } from "@/components/AppDetailClient";

export function generateStaticParams() {
  return FLAGSHIP_APPS.map((app) => ({ slug: app.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const app = getAppBySlug(slug);
  if (!app) return {};
  return {
    title: app.nameEn,
    description: app.taglineEn,
    openGraph: {
      title: `${app.nameEn} · HDC Company`,
      description: app.taglineEn,
    },
  };
}

export default async function AppDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const app = getAppBySlug(slug);
  if (!app) notFound();
  return <AppDetailClient app={app} />;
}
