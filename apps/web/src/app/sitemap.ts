import type { MetadataRoute } from "next";
import { getSeoSettings, resolveBaseUrl } from "@/lib/getSeoSettings";
import { sectors } from "@/data/studioCatalog";
import { mobileApps } from "@/data/mobileApps";

type Route = {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const seo = await getSeoSettings();
  const base = resolveBaseUrl(seo).replace(/\/+$/, "");
  const now = new Date();

  const routes: Route[] = [
    { path: "/", changeFrequency: "daily", priority: 1.0 },
    { path: "/projelerimiz", changeFrequency: "weekly", priority: 0.96 },
    { path: "/mobil-uygulama-gelistirme", changeFrequency: "weekly", priority: 0.94 },
    { path: "/sektorler", changeFrequency: "weekly", priority: 0.92 },
    ...sectors.map((sector) => ({ path: `/sektorler/${sector.slug}`, changeFrequency: "weekly" as const, priority: 0.88 })),
    ...mobileApps.map((app) => ({ path: `/mobil-uygulama/${app.slug}`, changeFrequency: "weekly" as const, priority: 0.9 })),
    { path: "/iletisim", changeFrequency: "monthly", priority: 0.75 },
    { path: "/hakkimizda", changeFrequency: "monthly", priority: 0.72 },
    { path: "/sss", changeFrequency: "monthly", priority: 0.7 },
    { path: "/gizlilik-politikasi", changeFrequency: "yearly", priority: 0.4 },
    { path: "/kullanim-kosullari", changeFrequency: "yearly", priority: 0.4 },
    { path: "/cerez-politikasi", changeFrequency: "yearly", priority: 0.35 },
    { path: "/kvkk-aydinlatma-metni", changeFrequency: "yearly", priority: 0.35 },
  ];

  return routes.map((route) => ({
    url: route.path === "/" ? base : `${base}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
