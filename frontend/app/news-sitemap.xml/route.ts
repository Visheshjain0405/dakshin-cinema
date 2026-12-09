import { NextResponse } from "next/server";
import {
  buildNewsSitemapXml,
  fetchAllPublishedArticlesForSitemap,
} from "@/lib/sitemap";

export const revalidate = 300;

export async function GET() {
  const articles = await fetchAllPublishedArticlesForSitemap(1000);
  const xml = buildNewsSitemapXml(articles);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
