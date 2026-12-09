import Link from "next/link";
import { EditorialPageShell } from "@/components/layout/EditorialPageShell";
import { buildStaticPageMetadata } from "@/lib/pageSeo";

export const metadata = buildStaticPageMetadata({
  title: "Editorial Policy",
  description:
    "Dakshin Cinema's editorial standards covering news sourcing, independence, AI-assisted drafting transparency, corrections, reviews, and media copyright.",
  path: "/editorial-policy",
});

export default function EditorialPolicyPage() {
  return (
    <EditorialPageShell
      breadcrumbLabel="Editorial Policy"
      eyebrow="Standards"
      title="Editorial Policy"
      lead="How Dakshin Cinema approaches news sourcing, AI-assisted drafting transparency, corrections, film criticism, and media attribution."
    >
      <h2>News Sourcing &amp; Verification</h2>
      <p>
        Our coverage draws on official production announcements, film studio
        communications, streaming platform schedules, and entertainment news
        sources. Where information is based on developing reports, we aim to
        attribute context clearly and avoid presenting speculation as confirmed
        fact.
      </p>

      <h2>Editorial Independence</h2>
      <p>
        Editorial decisions are kept separate from commercial relationships.
        Any sponsored features or brand collaborations are clearly distinguished
        from independent news coverage and film reviews.
      </p>

      <h2>AI-Assisted Content Practices</h2>
      <p>
        Dakshin Cinema&apos;s publishing workflow may use AI-assisted drafting
        tools to help structure and summarize source facts into readable English
        editorial drafts inside our content management system.{" "}
        <em>
          (Owner confirmation required: details of any pre-publication human
          editorial review steps should be confirmed by the publication owner.)
        </em>
      </p>

      <h2>Corrections &amp; Updates</h2>
      <p>
        When factual errors, outdated release dates, or attribution issues are
        reported or discovered, we update the affected article and reflect the
        updated timestamp. Readers may request corrections via our{" "}
        <Link href="/contact">Contact</Link> page.
      </p>

      <h2>Reviews &amp; Opinions</h2>
      <p>
        Reviews and opinion pieces evaluate filmmaking, performances, music, and
        storytelling independently and are presented separately from breaking
        news reporting.
      </p>

      <h2>Image &amp; Copyright Practices</h2>
      <p>
        Promotional stills, posters, and trailers remain the property of their
        respective studios, producers, and rights holders and are used in the
        context of entertainment news reporting and commentary. Copyright
        concerns may be submitted through our <Link href="/contact">Contact</Link>{" "}
        page.
      </p>
    </EditorialPageShell>
  );
}
