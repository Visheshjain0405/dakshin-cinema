import type { NavItem } from "../types";

export const primaryNavigation: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Telugu", href: "/category/telugu" },
  { label: "Tamil", href: "/category/tamil" },
  { label: "Malayalam", href: "/category/malayalam" },
  { label: "Kannada", href: "/category/kannada" },
  { label: "Bollywood", href: "/category/bollywood" },
  { label: "OTT", href: "/category/ott" },
  { label: "Reviews", href: "/category/reviews" },
  { label: "Movies", href: "/movies" },
  { label: "Celebrities", href: "/celebrities" },
];

export const homepageCategoryOrder = [
  { slug: "telugu", title: "Telugu Cinema", eyebrow: "Tollywood" },
  { slug: "tamil", title: "Tamil Cinema", eyebrow: "Kollywood" },
  { slug: "malayalam", title: "Malayalam Cinema", eyebrow: "Mollywood" },
  { slug: "kannada", title: "Kannada Cinema", eyebrow: "Sandalwood" },
  { slug: "bollywood", title: "Bollywood", eyebrow: "Hindi Cinema" },
  { slug: "ott", title: "OTT & Streaming", eyebrow: "Digital Releases" },
] as const;

export const footerSecondaryLinks: NavItem[] = [
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Editorial Policy", href: "/editorial-policy" },
  { label: "Advertise", href: "/advertise" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms and Conditions", href: "/terms-and-conditions" },
  { label: "Disclaimer", href: "/disclaimer" },
];
