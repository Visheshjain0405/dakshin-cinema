import Link from "next/link";
import { EditorialPageShell } from "@/components/layout/EditorialPageShell";
import { buildStaticPageMetadata } from "@/lib/pageSeo";

export const metadata = buildStaticPageMetadata({
  title: "Disclaimer",
  description:
    "Important editorial disclaimer regarding entertainment reporting, film reviews, release schedules, and external links on Dakshin Cinema.",
  path: "/disclaimer",
});

export default function DisclaimerPage() {
  return (
    <EditorialPageShell
      breadcrumbLabel="Disclaimer"
      eyebrow="Legal"
      title="Disclaimer"
      lead="Editorial and informational notice regarding entertainment coverage, film reviews, release schedules, and external links."
    >
      <h2>Entertainment News &amp; Editorial Information</h2>
      <p>
        All articles, casting updates, box office reports, and streaming
        schedules published on Dakshin Cinema are provided for general
        informational and entertainment purposes. Production timelines and
        theatrical or OTT release dates frequently change based on decisions by
        filmmakers, distributors, and streaming platforms.
      </p>

      <h2>Accuracy &amp; Corrections</h2>
      <p>
        We strive to publish accurate, clearly attributed information. However,
        we cannot guarantee that every piece of content is completely free of
        omissions or continuously updated in real time as industry announcements
        evolve. If you notice an inaccuracy, please notify us via our{" "}
        <Link href="/contact">Contact</Link> page so we can review and issue
        corrections promptly.
      </p>

      <h2>Reviews &amp; Opinions</h2>
      <p>
        Film reviews, critiques, and commentary reflect editorial perspectives
        and artistic evaluation rather than objective statements of fact.
      </p>

      <h2>External Links &amp; Third-Party Content</h2>
      <p>
        Links to third-party websites, trailers, or official announcements are
        provided for reader convenience. Dakshin Cinema is not responsible for
        the content, accuracy, or availability of external sites.
      </p>
    </EditorialPageShell>
  );
}
