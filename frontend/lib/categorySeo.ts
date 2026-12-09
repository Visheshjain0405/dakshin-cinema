import type { Metadata } from "next";
import type { ResolvedCategory } from "../config/categories";
import { getSiteUrl, siteConfig } from "../config/site";

export function buildCategoryMetadata(
  category: ResolvedCategory,
  page = 1
): Metadata {
  if (!category.isKnown) {
    return {
      title: "Category Not Found",
      robots: { index: false, follow: false },
    };
  }

  const baseUrl = getSiteUrl();
  const canonicalPath =
    page > 1
      ? `/category/${category.canonicalSlug}?page=${page}`
      : `/category/${category.canonicalSlug}`;
  const canonicalUrl = `${baseUrl}${canonicalPath}`;

  const title =
    page > 1
      ? `${category.name} — Page ${page}`
      : `${category.name} News & Updates`;

  return {
    title,
    description: category.description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: category.backendExists
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      url: canonicalUrl,
      siteName: siteConfig.name,
      title: `${title} | ${siteConfig.name}`,
      description: category.description,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${siteConfig.name}`,
      description: category.description,
      creator: siteConfig.twitterHandle,
    },
  };
}

export function buildCategoryBreadcrumbJsonLd(category: ResolvedCategory) {
  const baseUrl = siteConfig.url.replace(/\/+$/, "");

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: category.name,
        item: `${baseUrl}/category/${category.canonicalSlug}`,
      },
    ],
  };
}
