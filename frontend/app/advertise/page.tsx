import Link from "next/link";
import { EditorialPageShell } from "@/components/layout/EditorialPageShell";
import { ContactEmailDisplay } from "@/components/layout/ContactEmailDisplay";
import { buildStaticPageMetadata } from "@/lib/pageSeo";

export const metadata = buildStaticPageMetadata({
  title: "Advertise With Us",
  description:
    "Advertising enquiries, brand partnerships, and sponsored content opportunities with Dakshin Cinema.",
  path: "/advertise",
});

export default function AdvertisePage() {
  return (
    <EditorialPageShell
      breadcrumbLabel="Advertise With Us"
      eyebrow="Partnerships"
      title="Advertise With Us"
      lead="Collaborate with Dakshin Cinema for brand partnerships, film promotions, and clearly labelled sponsored content."
    >
      <h2>Advertising Enquiries</h2>
      <p>
        Dakshin Cinema welcomes enquiries from film studios, streaming
        platforms, entertainment brands, and agencies looking to connect with
        readers interested in Indian cinema.
      </p>

      <h2>Brand Partnerships &amp; Sponsored Content</h2>
      <p>
        Available collaboration formats and campaign details are discussed
        directly based on campaign goals and editorial suitability.{" "}
        <em>
          (Owner confirmation required: specific ad formats, rate cards, and
          media kit details are provided directly upon enquiry.)
        </em>
      </p>

      <h2>Editorial Separation</h2>
      <p>
        Sponsored content and paid promotions are always clearly labelled and
        kept strictly separate from Dakshin Cinema&apos;s independent news
        reporting and film reviews. Advertising relationships do not influence
        editorial coverage or critical ratings. See our{" "}
        <Link href="/editorial-policy">Editorial Policy</Link> for more details.
      </p>

      <h2>Get in Touch</h2>
      <p>
        To discuss advertising or partnership opportunities, please email:{" "}
        <ContactEmailDisplay subject="Advertising & Partnership Enquiry — Dakshin Cinema" />{" "}
        or visit our <Link href="/contact">Contact</Link> page.
      </p>
    </EditorialPageShell>
  );
}
