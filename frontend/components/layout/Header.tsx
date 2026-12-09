"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Menu, Search, X } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { IconButton } from "@/components/ui/IconButton";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { primaryNavigation } from "@/config/navigation";
import { siteConfig } from "@/config/site";

const MobileNavigation = dynamic(
  () =>
    import("@/components/layout/MobileNavigation").then(
      (mod) => mod.MobileNavigation
    ),
  { ssr: false }
);

const SearchBox = dynamic(
  () => import("@/components/layout/SearchBox").then((mod) => mod.SearchBox),
  { ssr: false }
);

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-xs">
        {/* Masthead */}
        <Container className="flex h-16 items-center justify-between gap-4 sm:h-20">
          {/* Left: Mobile Menu Button (mobile/tablet) + Tagline (desktop) */}
          <div className="flex items-center gap-2 lg:min-w-[200px]">
            <div className="lg:hidden">
              <IconButton
                label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation-drawer"
              >
                <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </IconButton>
            </div>
            <span className="hidden text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary lg:inline-block">
              {siteConfig.tagline}
            </span>
          </div>

          {/* Center: Wordmark */}
          <div className="flex flex-col items-center text-center">
            <Link
              href="/"
              className="font-editorial text-2xl font-bold tracking-tight text-foreground transition-colors hover:text-accent sm:text-3xl"
            >
              {siteConfig.name}
            </Link>
          </div>

          {/* Right: Search Toggle + Theme Toggle */}
          <div className="flex items-center justify-end gap-1 lg:min-w-[200px]">
            <IconButton
              label={searchOpen ? "Close search" : "Search articles"}
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-expanded={searchOpen}
              variant="ghost"
              size="sm"
            >
              {searchOpen ? (
                <X className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Search className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              )}
            </IconButton>
            <ThemeToggle />
          </div>
        </Container>

        {/* Expandable Search Panel */}
        {searchOpen && (
          <div className="border-t border-border bg-background py-3">
            <Container size="narrow">
              <SearchBox
                autoFocus
                onNavigate={() => setSearchOpen(false)}
                onClose={() => setSearchOpen(false)}
              />
            </Container>
          </div>
        )}

        {/* Desktop Primary Navigation */}
        <div className="hidden border-t border-border lg:block">
          <Container>
            <nav aria-label="Primary sections">
              <ul className="flex items-center justify-center gap-5 xl:gap-7 py-3">
                {primaryNavigation.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="relative py-1 text-xs font-semibold uppercase tracking-[0.16em] text-foreground transition-colors hover:text-accent after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-center after:scale-x-0 after:bg-accent after:transition-transform after:duration-200 hover:after:scale-x-100"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </Container>
        </div>
      </header>

      {mobileMenuOpen && (
        <MobileNavigation
          isOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        />
      )}
    </>
  );
}
