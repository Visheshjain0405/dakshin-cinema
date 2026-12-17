import type { SocialLink } from "../types";

export function normalizeSiteUrl(rawUrl?: string): string {
  const candidate = (rawUrl || "http://localhost:3001").trim();
  try {
    const parsed = new URL(candidate);
    return parsed.origin.replace(/\/+$/, "");
  } catch {
    return "http://localhost:3001";
  }
}

export function getSiteUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : undefined);
  return normalizeSiteUrl(configured);
}

export function getContactEmail(): {
  address: string;
  isConfigured: boolean;
} {
  const configured = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  if (configured) {
    return { address: configured, isConfigured: true };
  }
  return { address: "CONTACT_EMAIL", isConfigured: false };
}

const siteUrl = getSiteUrl();
const contactEmail = getContactEmail();

export const siteConfig = {
  name: "Dakshin Cinema",
  shortName: "DC",
  publisherName: "Dakshin Cinema",
  tagline: "Indian Cinema & Entertainment Journal",
  description:
    "An English-language digital publication covering Telugu, Tamil, Malayalam, Kannada, Bollywood, OTT releases, and thoughtful film criticism.",
  url: siteUrl,
  logoUrl: `${siteUrl}/icon.svg`,
  defaultOgImage: `${siteUrl}/icon.svg`,
  language: "en",
  locale: "en_IN",
  twitterHandle: "@dakshincinema",
  email: contactEmail.address,
  isContactEmailConfigured: contactEmail.isConfigured,
  copyrightHolder: "Dakshin Cinema",
  socialLinks: [
    { label: "X (Twitter)", href: "#social-x", handle: "@dakshincinema" },
    { label: "Instagram", href: "https://instagram.com/dakshincinema6", handle: "@dakshincinema6" },
    { label: "YouTube", href: "#social-youtube", handle: "Dakshin Cinema" },
  ] satisfies SocialLink[],
} as const;
