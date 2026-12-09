import type { CategorySummary } from "../types";

export interface CategoryDefinition {
  slug: string;
  name: string;
  eyebrow: string;
  description: string;
  aliases: string[];
}

export const EDITORIAL_CATEGORIES: CategoryDefinition[] = [
  {
    slug: "telugu",
    name: "Telugu Cinema",
    eyebrow: "Tollywood",
    description:
      "Latest Telugu cinema news, movie updates, trailers, box office insights, and Tollywood industry developments.",
    aliases: ["telugu", "tollywood"],
  },
  {
    slug: "tamil",
    name: "Tamil Cinema",
    eyebrow: "Kollywood",
    description:
      "Tamil cinema news, Kollywood updates, upcoming movie releases, filmmaker interviews, and entertainment stories.",
    aliases: ["tamil", "kollywood"],
  },
  {
    slug: "malayalam",
    name: "Malayalam Cinema",
    eyebrow: "Mollywood",
    description:
      "Malayalam cinema news, Mollywood updates, independent films, theatrical releases, and industry developments.",
    aliases: ["malayalam", "mollywood"],
  },
  {
    slug: "kannada",
    name: "Kannada Cinema",
    eyebrow: "Sandalwood",
    description:
      "Kannada cinema news, Sandalwood updates, casting announcements, and upcoming movie releases.",
    aliases: ["kannada", "sandalwood"],
  },
  {
    slug: "bollywood",
    name: "Bollywood",
    eyebrow: "Hindi Cinema",
    description:
      "Hindi cinema news, Bollywood updates, casting announcements, trailers, and theatrical movie releases.",
    aliases: ["bollywood", "hindi"],
  },
  {
    slug: "ott",
    name: "OTT & Streaming",
    eyebrow: "Digital Releases",
    description:
      "OTT releases, streaming platform updates, web series trailers, and digital movie premieres across Indian languages.",
    aliases: ["ott", "streaming"],
  },
  {
    slug: "reviews",
    name: "Reviews",
    eyebrow: "Film Criticism",
    description:
      "In-depth movie reviews, streaming series critiques, and editorial perspectives on contemporary Indian cinema.",
    aliases: ["reviews", "review"],
  },
];

export const ALL_NEWS_CATEGORY: CategoryDefinition = {
  slug: "all",
  name: "Latest News",
  eyebrow: "All Sections",
  description:
    "All published Indian cinema news, industry updates, OTT premieres, and film reviews from Dakshin Cinema.",
  aliases: ["all"],
};

export interface ResolvedCategory {
  isKnown: boolean;
  isAll: boolean;
  backendExists: boolean;
  canonicalSlug: string;
  querySlug?: string;
  name: string;
  eyebrow: string;
  description: string;
}

export function resolveCategory(
  rawSlug: string,
  backendCategories: CategorySummary[]
): ResolvedCategory {
  const normalized = rawSlug.trim().toLowerCase();

  if (normalized === "all") {
    return {
      isKnown: true,
      isAll: true,
      backendExists: true,
      canonicalSlug: "all",
      querySlug: undefined,
      name: ALL_NEWS_CATEGORY.name,
      eyebrow: ALL_NEWS_CATEGORY.eyebrow,
      description: ALL_NEWS_CATEGORY.description,
    };
  }

  const configured = EDITORIAL_CATEGORIES.find(
    (cat) => cat.slug === normalized || cat.aliases.includes(normalized)
  );

  const backendBySlug = new Map(
    backendCategories.map((cat) => [cat.slug.toLowerCase(), cat])
  );

  const candidateSlugs = configured ? configured.aliases : [normalized];
  const matchedBackend = candidateSlugs
    .map((s) => backendBySlug.get(s))
    .find(Boolean);

  if (!configured && !matchedBackend) {
    return {
      isKnown: false,
      isAll: false,
      backendExists: false,
      canonicalSlug: normalized,
      name: normalized,
      eyebrow: "Section",
      description: "",
    };
  }

  return {
    isKnown: true,
    isAll: false,
    backendExists: Boolean(matchedBackend),
    canonicalSlug: configured?.slug || matchedBackend!.slug,
    querySlug: matchedBackend?.slug,
    name: configured?.name || matchedBackend!.name,
    eyebrow: configured?.eyebrow || matchedBackend!.name,
    description:
      configured?.description ||
      matchedBackend?.description?.trim() ||
      `Latest ${matchedBackend?.name || configured?.name} news and updates on Dakshin Cinema.`,
  };
}
