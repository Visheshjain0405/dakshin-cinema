import type { Metadata } from "next";
import { getSiteUrl, siteConfig } from "../config/site";

export interface StaticPageSeoInput {
  title: string;
  description: string;
  path: string;
}

export function buildStaticPageMetadata({
  title,
  description,
  path,
}: StaticPageSeoInput): Metadata {
  const baseUrl = getSiteUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl = `${baseUrl}${normalizedPath}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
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
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${siteConfig.name}`,
      description,
      creator: siteConfig.twitterHandle,
    },
  };
}
