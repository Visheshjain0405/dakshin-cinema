import type { Metadata } from "next";
import { siteConfig } from "../config/site";
import { normalizeSearchQuery } from "./api";

export function buildSearchMetadata(
  rawQuery?: string,
  page = 1
): Metadata {
  const query = normalizeSearchQuery(rawQuery);
  const baseUrl = siteConfig.url.replace(/\/+$/, "");

  const title = query
    ? page > 1
      ? `Search: "${query}" — Page ${page}`
      : `Search: "${query}"`
    : "Search Cinema News";

  const description = query
    ? `Search results for "${query}" across ${siteConfig.name} published Indian cinema news, reviews, and OTT updates.`
    : `Search published Telugu, Tamil, Malayalam, Kannada, Bollywood, OTT, and film review articles on ${siteConfig.name}.`;

  const searchParams = new URLSearchParams();
  if (query) searchParams.set("q", query);
  if (page > 1) searchParams.set("page", String(page));
  const queryString = searchParams.toString();
  const canonicalUrl = queryString
    ? `${baseUrl}/search?${queryString}`
    : `${baseUrl}/search`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: false,
      follow: true,
    },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      url: canonicalUrl,
      siteName: siteConfig.name,
      title: `${title} | ${siteConfig.name}`,
      description,
    },
  };
}
