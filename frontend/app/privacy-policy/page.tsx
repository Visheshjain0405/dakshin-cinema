import Link from "next/link";
import { EditorialPageShell } from "@/components/layout/EditorialPageShell";
import { ContactEmailDisplay } from "@/components/layout/ContactEmailDisplay";
import { buildStaticPageMetadata } from "@/lib/pageSeo";

export const metadata = buildStaticPageMetadata({
  title: "Privacy Policy",
  description:
    "How Dakshin Cinema handles browser preferences, server request data, external links, and privacy enquiries.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return (
    <EditorialPageShell
      breadcrumbLabel="Privacy Policy"
      eyebrow="Legal"
      title="Privacy Policy"
      lead="This Privacy Policy explains how Dakshin Cinema handles technical information when you browse our website."
    >
      <h2>Information Collected When You Visit</h2>
      <p>
        Dakshin Cinema is a public news publication that does not require user
        accounts or logins to read articles. When you access our pages, standard
        web server and network infrastructure logs (such as IP address, browser
        user-agent, requested URL, and timestamp) may be processed temporarily
        for security, rate limiting, and operational reliability.
      </p>

      <h2>Cookies &amp; Local Storage</h2>
      <p>
        The website uses browser <code>localStorage</code> (key{" "}
        <code>dc-theme</code>) strictly to remember your chosen light or dark
        reading theme preference across visits. No advertising or cross-site
        tracking cookies are set by the current frontend application.
      </p>

      <h2>Analytics &amp; Usage Measurement</h2>
      <p>
        No third-party analytics service (such as Google Analytics) is currently
        configured in the public frontend.{" "}
        <em>
          (Owner confirmation required: if an analytics provider is enabled in
          production, this section must be updated to identify the provider and
          data practices before launch.)
        </em>
      </p>

      <h2>Third-Party Services &amp; External Links</h2>
      <p>
        Articles may link to external websites, official trailers, or social
        sharing platforms (such as WhatsApp, Facebook, and X). Clicking those
        links leaves Dakshin Cinema, and those third-party services operate under
        their own privacy policies.
      </p>

      <h2>Data Retention &amp; Security</h2>
      <p>
        We apply standard transport and application security headers and rate
        limiting on public endpoints.{" "}
        <em>
          (Owner confirmation required: exact hosting-provider log retention
          windows should be confirmed and documented according to the chosen
          deployment environment.)
        </em>
      </p>

      <h2>Your Choices &amp; Privacy Enquiries</h2>
      <p>
        You can clear your saved theme preference at any time by clearing site
        storage in your browser settings. For privacy questions or requests,
        contact <ContactEmailDisplay subject="Privacy Enquiry — Dakshin Cinema" />{" "}
        or visit our <Link href="/contact">Contact</Link> page.
      </p>

      <h2>Policy Updates</h2>
      <p>
        We may update this Privacy Policy as our website features or legal
        obligations evolve. Updates will be published directly on this page.
      </p>
    </EditorialPageShell>
  );
}
