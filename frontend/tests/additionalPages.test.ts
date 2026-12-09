import test from "node:test";
import assert from "node:assert/strict";
import { footerSecondaryLinks } from "../config/navigation";
import { getContactEmail } from "../config/site";
import { buildStaticPageMetadata } from "../lib/pageSeo";
import { buildMainSitemapEntries } from "../lib/sitemap";

const REQUIRED_PHASE_8_ROUTES = [
  "/about",
  "/contact",
  "/editorial-policy",
  "/advertise",
  "/privacy-policy",
  "/terms-and-conditions",
  "/disclaimer",
];

test("footerSecondaryLinks includes all seven informational and legal routes", () => {
  const hrefs = new Set(footerSecondaryLinks.map((item) => item.href));
  for (const route of REQUIRED_PHASE_8_ROUTES) {
    assert.ok(hrefs.has(route), `Missing footer link for ${route}`);
  }
});

test("getContactEmail returns placeholder when env is unset and configured value when set", () => {
  const original = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  try {
    delete process.env.NEXT_PUBLIC_CONTACT_EMAIL;
    const unconfigured = getContactEmail();
    assert.equal(unconfigured.isConfigured, false);
    assert.equal(unconfigured.address, "CONTACT_EMAIL");

    process.env.NEXT_PUBLIC_CONTACT_EMAIL = "desk@dakshincinema.com";
    const configured = getContactEmail();
    assert.equal(configured.isConfigured, true);
    assert.equal(configured.address, "desk@dakshincinema.com");
  } finally {
    if (original === undefined) {
      delete process.env.NEXT_PUBLIC_CONTACT_EMAIL;
    } else {
      process.env.NEXT_PUBLIC_CONTACT_EMAIL = original;
    }
  }
});

test("buildStaticPageMetadata generates unique canonical URLs and index, follow directives", () => {
  const seenTitles = new Set<string>();
  const seenCanonicals = new Set<string>();

  for (const route of REQUIRED_PHASE_8_ROUTES) {
    const meta = buildStaticPageMetadata({
      title: `Title for ${route}`,
      description: `Description for ${route}`,
      path: route,
    });

    assert.ok(typeof meta.title === "string");
    assert.ok(!seenTitles.has(meta.title as string));
    seenTitles.add(meta.title as string);

    const canonical = String(meta.alternates?.canonical);
    assert.ok(canonical.endsWith(route));
    assert.ok(!seenCanonicals.has(canonical));
    seenCanonicals.add(canonical);

    assert.deepEqual(meta.robots, { index: true, follow: true });
  }
});

test("buildMainSitemapEntries includes Phase 8 informational and legal pages", () => {
  const entries = buildMainSitemapEntries([], []);
  const urls = entries.map((e) => e.url);

  for (const route of REQUIRED_PHASE_8_ROUTES) {
    assert.ok(
      urls.some((u) => u.endsWith(route)),
      `Sitemap missing ${route}`
    );
  }
});
