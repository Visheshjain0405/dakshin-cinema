import Link from "next/link";
import { EditorialPageShell } from "@/components/layout/EditorialPageShell";
import { buildStaticPageMetadata } from "@/lib/pageSeo";

export const metadata = buildStaticPageMetadata({
  title: "Terms and Conditions",
  description:
    "Terms governing use of the Dakshin Cinema website, editorial content, intellectual property, and external links.",
  path: "/terms-and-conditions",
});

export default function TermsPage() {
  return (
    <EditorialPageShell
      breadcrumbLabel="Terms and Conditions"
      eyebrow="Legal"
      title="Terms and Conditions"
      lead="Please read these Terms and Conditions carefully before using the Dakshin Cinema website."
    >
      <h2>Website Usage</h2>
      <p>
        By accessing or reading Dakshin Cinema, you agree to use the website
        for lawful, personal, and non-commercial informational purposes in
        accordance with these terms.
      </p>

      <h2>Intellectual Property &amp; Editorial Content</h2>
      <p>
        Unless otherwise attributed, original articles, headlines, layouts,
        branding, and site design published on Dakshin Cinema are the
        intellectual property of Dakshin Cinema or its respective rights
        holders. You may share links to published pages, but you may not
        republish, scrape, or redistribute full articles without prior
        permission.
      </p>

      <h2>Acceptable Use</h2>
      <p>
        You agree not to disrupt website operations, bypass rate limits, attempt
        unauthorized access to backend systems, or use automated tools to
        harvest content in a manner that degrades service availability.
      </p>

      <h2>External Links</h2>
      <p>
        Dakshin Cinema may contain links to third-party websites and streaming
        platforms. We do not control or endorse external sites and are not
        responsible for their content, availability, or practices.
      </p>

      <h2>Limitation of Liability</h2>
      <p>
        Dakshin Cinema provides entertainment news and editorial commentary on
        an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis. To the
        extent permitted by applicable law, Dakshin Cinema shall not be liable
        for indirect, incidental, or consequential damages arising from use of
        the website.
      </p>

      <h2>Changes to the Website and Terms</h2>
      <p>
        We may modify website features or update these Terms and Conditions from
        time to time. Continued use of the website after updates are posted
        constitutes acceptance of the revised terms. For questions, please visit{" "}
        <Link href="/contact">Contact</Link>.
      </p>
    </EditorialPageShell>
  );
}
