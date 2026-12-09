import sanitizeHtml from "sanitize-html";
import { siteConfig } from "../config/site";
import type { TocItem } from "../types";

export interface ProcessedArticleHtml {
  sanitizedHtml: string;
  headings: TocItem[];
  imageCount: number;
}

const ALLOWED_TAGS = [
  "p",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "strong",
  "b",
  "em",
  "i",
  "blockquote",
  "a",
  "img",
  "figure",
  "figcaption",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "br",
];

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/&[a-z0-9#]+;/gi, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function decodeBasicEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function isExternalHttpUrl(href: string): boolean {
  if (!/^https?:\/\//i.test(href)) {
    return false;
  }
  try {
    const linkHost = new URL(href).host;
    const siteHost = new URL(siteConfig.url).host;
    return linkHost !== siteHost;
  } catch {
    return true;
  }
}

export function sanitizeArticleBodyHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== "string") {
    return "";
  }

  // Strip embedded backend TOC nav before sanitizing so the dedicated TOC renders cleanly
  const withoutBackendToc = rawHtml.replace(
    /<nav\b[^>]*data-toc=["']true["'][^>]*>[\s\S]*?<\/nav>/gi,
    ""
  );

  return sanitizeHtml(withoutBackendToc, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel", "title"],
      img: ["src", "alt", "title", "width", "height", "loading", "decoding"],
      h2: ["id"],
      h3: ["id"],
      h4: ["id"],
      th: ["colspan", "rowspan", "scope"],
      td: ["colspan", "rowspan"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: {
      img: ["http", "https"],
      a: ["http", "https", "mailto"],
    },
    disallowedTagsMode: "discard",
    nonTextTags: [
      "script",
      "style",
      "textarea",
      "option",
      "noscript",
      "iframe",
      "object",
      "embed",
      "svg",
      "form",
    ],
    transformTags: {
      a: (tagName, attribs) => {
        const href = (attribs.href || "").trim();
        if (!href) {
          return { tagName, attribs: {} };
        }
        const nextAttribs: Record<string, string> = { href };
        if (attribs.title) {
          nextAttribs.title = attribs.title;
        }
        if (isExternalHttpUrl(href)) {
          nextAttribs.target = "_blank";
          nextAttribs.rel = "noopener noreferrer";
        }
        return { tagName, attribs: nextAttribs };
      },
      img: (tagName, attribs) => {
        const src = (attribs.src || "").trim();
        if (!src) {
          return { tagName: "span", attribs: {} };
        }
        const nextAttribs: Record<string, string> = {
          src,
          alt: attribs.alt || "Dakshin Cinema article image",
          loading: "lazy",
          decoding: "async",
        };
        if (attribs.title) nextAttribs.title = attribs.title;
        if (attribs.width && /^\d+$/.test(attribs.width)) {
          nextAttribs.width = attribs.width;
        }
        if (attribs.height && /^\d+$/.test(attribs.height)) {
          nextAttribs.height = attribs.height;
        }
        return { tagName, attribs: nextAttribs };
      },
    },
  }).trim();
}

export function processArticleHtml(rawHtml: string): ProcessedArticleHtml {
  const cleanHtml = sanitizeArticleBodyHtml(rawHtml);
  if (!cleanHtml) {
    return { sanitizedHtml: "", headings: [], imageCount: 0 };
  }

  const usedIds = new Set<string>();
  const extractedHeadings: TocItem[] = [];
  let headingCounter = 0;

  const htmlWithIds = cleanHtml.replace(
    /<(h[23])(?:\s+[^>]*)?>([\s\S]*?)<\/\1>/gi,
    (_match, tag: string, innerHtml: string) => {
      headingCounter += 1;
      const level = tag.toLowerCase() === "h3" ? 3 : 2;
      const plainText = decodeBasicEntities(
        innerHtml.replace(/<[^>]+>/g, " ")
      )
        .replace(/\s+/g, " ")
        .trim();

      if (!plainText) {
        return `<${tag}>${innerHtml}</${tag}>`;
      }

      const baseId = slugifyHeading(plainText) || `section-${headingCounter}`;
      let uniqueId = baseId;
      let suffix = 2;
      while (usedIds.has(uniqueId)) {
        uniqueId = `${baseId}-${suffix}`;
        suffix += 1;
      }
      usedIds.add(uniqueId);

      extractedHeadings.push({
        id: uniqueId,
        text: plainText,
        level,
      });

      return `<${tag} id="${uniqueId}">${innerHtml}</${tag}>`;
    }
  );

  const imageMatches = htmlWithIds.match(/<img\b/gi);
  const imageCount = imageMatches ? imageMatches.length : 0;

  // Hide TOC if article has fewer than 2 headings
  const headings = extractedHeadings.length >= 2 ? extractedHeadings : [];

  return {
    sanitizedHtml: htmlWithIds,
    headings,
    imageCount,
  };
}
