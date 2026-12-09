import type { MetadataRoute } from "next";
import { buildRobotsConfig } from "@/lib/sitemap";

export default function robots(): MetadataRoute.Robots {
  return buildRobotsConfig();
}
