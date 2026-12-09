import Link from "next/link";
import { EditorialPageShell } from "@/components/layout/EditorialPageShell";
import { ContactEmailDisplay } from "@/components/layout/ContactEmailDisplay";
import { buildStaticPageMetadata } from "@/lib/pageSeo";

export const metadata = buildStaticPageMetadata({
  title: "Contact Us",
  description:
    "Reach Dakshin Cinema for general editorial enquiries, news tips, corrections, feedback, and advertising partnerships.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <EditorialPageShell
      breadcrumbLabel="Contact"
      eyebrow="Connect"
      title="Contact Dakshin Cinema"
      lead="Reach our team for editorial enquiries, news tips, article corrections, reader feedback, and commercial partnerships."
    >
      <h2>General Editorial Enquiries</h2>
      <p>
        For general questions about Dakshin Cinema, press releases, or interview
        requests, please write to:{" "}
        <ContactEmailDisplay subject="Editorial Enquiry — Dakshin Cinema" />.
      </p>

      <h2>News Tips &amp; Story Submissions</h2>
      <p>
        Publicists, filmmakers, and readers with verified cinema updates,
        official announcements, or press kits may share details at:{" "}
        <ContactEmailDisplay subject="News Tip — Dakshin Cinema" />.
      </p>

      <h2>Corrections &amp; Reader Feedback</h2>
      <p>
        If you spot a factual error, broken link, or attribution issue in any
        published article, please include the article URL and supporting details
        in an email to:{" "}
        <ContactEmailDisplay subject="Correction / Feedback — Dakshin Cinema" />
        .
      </p>

      <h2>Advertising &amp; Partnerships</h2>
      <p>
        For brand partnerships, display placements, or sponsored campaigns,
        review our <Link href="/advertise">Advertise With Us</Link> guidelines
        or contact:{" "}
        <ContactEmailDisplay subject="Advertising Enquiry — Dakshin Cinema" />.
      </p>
    </EditorialPageShell>
  );
}
