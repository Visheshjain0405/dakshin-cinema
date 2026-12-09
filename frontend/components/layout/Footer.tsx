import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Divider } from "@/components/ui/Divider";
import {
  footerSecondaryLinks,
  primaryNavigation,
} from "@/config/navigation";
import { siteConfig } from "@/config/site";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t-2 border-foreground bg-surface text-foreground">
      <Container className="py-12 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <Link
              href="/"
              className="font-editorial text-2xl font-bold tracking-tight text-foreground"
            >
              {siteConfig.name}
            </Link>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              {siteConfig.tagline}
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-secondary">
              {siteConfig.description}
            </p>
          </div>

          {/* Sections Column */}
          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground">
              Sections
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5">
              {primaryNavigation.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-sm text-secondary transition-colors hover:text-accent"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Publication & Social Column */}
          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground">
              Publication
            </h2>
            <ul className="mt-4 space-y-2.5">
              {footerSecondaryLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-sm text-secondary transition-colors hover:text-accent"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <h3 className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-foreground">
              Follow
            </h3>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
              {siteConfig.socialLinks.map((social) => (
                <li key={social.label}>
                  <Link
                    href={social.href}
                    className="text-xs font-medium text-secondary underline decoration-border underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                  >
                    {social.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Divider className="my-8" />

        <div className="flex flex-col items-start justify-between gap-3 text-xs text-secondary sm:flex-row sm:items-center">
          <p>
            &copy; {currentYear} {siteConfig.copyrightHolder}. All rights
            reserved.
          </p>
          <p>Independent Indian Cinema Journalism</p>
        </div>
      </Container>
    </footer>
  );
}
