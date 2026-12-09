import type { Metadata } from "next";
import { getSiteUrl, siteConfig } from "../config/site";
import type { NewsArticle } from "../types";

export function resolveArticleUrl(article: NewsArticle): string {
  const base = getSiteUrl();
  const fallback = `${base}/news/${article.slug}`;

  if (!article.canonicalUrl) {
    return fallback;
  }

  try {
    const canonicalParsed = new URL(article.canonicalUrl);
    const siteParsed = new URL(base);
    if (
      !["http:", "https:"].includes(canonicalParsed.protocol) ||
      canonicalParsed.host !== siteParsed.host
    ) {
      return fallback;
    }
    return canonicalParsed.toString().replace(/\/+$/, "");
  } catch {
    return fallback;
  }
}

export function buildArticleMetadata(article: NewsArticle): Metadata {
  const title = article.seo?.metaTitle?.trim() || article.title;
  const description = article.seo?.metaDescription?.trim() || article.excerpt;
  const canonicalUrl = resolveArticleUrl(article);
  const isPublished = article.status === "published";

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: isPublished
      ? { index: true, follow: true }
      : { index: false, follow: false },
    authors: [{ name: article.author }],
    openGraph: {
      type: "article",
      locale: siteConfig.locale,
      url: canonicalUrl,
      siteName: siteConfig.name,
      title,
      description,
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt || article.publishedAt,
      authors: [article.author],
      section: article.categoryName,
      tags: article.tags.length > 0 ? article.tags : undefined,
      images: article.image?.url
        ? [
            {
              url: article.image.url,
              alt: article.image.alt || title,
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: siteConfig.twitterHandle,
      images: article.image?.url ? [article.image.url] : undefined,
    },
  };
}

export function buildArticleJsonLd(article: NewsArticle) {
  const canonicalUrl = resolveArticleUrl(article);
  const baseUrl = siteConfig.url.replace(/\/+$/, "");

  const newsArticleSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.seo?.metaDescription?.trim() || article.excerpt,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt || article.publishedAt,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    author: {
      "@type": "Person",
      name: article.author,
    },
    publisher: {
      "@type": "NewsMediaOrganization",
      name: siteConfig.publisherName,
      url: baseUrl,
      logo: {
        "@type": "ImageObject",
        url: siteConfig.logoUrl,
      },
    },
    articleSection: article.categoryName,
  };

  if (article.image?.url) {
    newsArticleSchema.image = [article.image.url];
  }

  const breadcrumbSchema = {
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
        name: article.categoryName,
        item: `${baseUrl}/category/${article.categorySlug}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: article.title,
        item: canonicalUrl,
      },
    ],
  };

  return {
    newsArticleSchema,
    breadcrumbSchema,
  };
}

export function safeSerializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
