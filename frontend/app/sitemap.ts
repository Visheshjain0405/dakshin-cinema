import type { MetadataRoute } from "next";
import { buildMainSitemapEntries, getSitemapData } from "@/lib/sitemap";

export const dynamic = "force-dynamic";
export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { articles, categories, movies, celebrities } = await getSitemapData();
  return buildMainSitemapEntries(articles, categories, movies, celebrities);
}
