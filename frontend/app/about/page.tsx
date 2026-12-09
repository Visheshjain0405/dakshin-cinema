import Link from "next/link";
import { EditorialPageShell } from "@/components/layout/EditorialPageShell";
import { buildStaticPageMetadata } from "@/lib/pageSeo";

export const metadata = buildStaticPageMetadata({
  title: "About Dakshin Cinema",
  description:
    "Learn about Dakshin Cinema, an English-language publication covering Telugu, Tamil, Malayalam, Kannada, Bollywood, OTT releases, and film criticism.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <EditorialPageShell
      breadcrumbLabel="About"
      eyebrow="Publication"
      title="About Dakshin Cinema"
      lead="An English-language digital publication dedicated to Indian cinema, regional storytelling, streaming releases, and thoughtful film criticism."
    >
      <h2>What Dakshin Cinema Covers</h2>
      <p>
        Dakshin Cinema brings together news, release updates, industry
        developments, and critical perspectives across India&apos;s major film
        industries. Our coverage spans{" "}
        <Link href="/category/telugu">Telugu</Link>,{" "}
        <Link href="/category/tamil">Tamil</Link>,{" "}
        <Link href="/category/malayalam">Malayalam</Link>,{" "}
        <Link href="/category/kannada">Kannada</Link>, and{" "}
        <Link href="/category/bollywood">Bollywood</Link> cinema, alongside{" "}
        <Link href="/category/ott">OTT &amp; Streaming</Link> premieres and{" "}
        <Link href="/category/reviews">film reviews</Link>.
      </p>

      <h2>Our Editorial Mission</h2>
      <p>
        Our goal is to deliver timely, informative, and engaging entertainment
        journalism for readers following Indian cinema in English. We focus on
        clarity, context, and respectful coverage of filmmakers, technicians,
        performers, and evolving distribution platforms.
      </p>

      <h2>Commitment to Accuracy</h2>
      <p>
        We aim to present verified production announcements, official trailer
        and release schedules, and clearly attributed reporting. When errors or
        outdated details are identified, we update published articles promptly.
        You can read more about our standards on our{" "}
        <Link href="/editorial-policy">Editorial Policy</Link> page.
      </p>

      <h2>Get in Touch</h2>
      <p>
        For story tips, corrections, or general enquiries, please visit our{" "}
        <Link href="/contact">Contact</Link> page. For brand collaborations and
        sponsorships, see <Link href="/advertise">Advertise With Us</Link>.
      </p>
    </EditorialPageShell>
  );
}
