"use client";

import { useEffect } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { SearchBox } from "@/components/layout/SearchBox";
import { primaryNavigation } from "@/config/navigation";
import { siteConfig } from "@/config/site";

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileNavigation({ isOpen, onClose }: MobileNavigationProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      id="mobile-navigation-drawer"
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <div
        className="fixed inset-0 bg-black/40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 left-0 flex w-full max-w-xs flex-col border-r border-border bg-background p-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <Link
            href="/"
            onClick={onClose}
            className="font-editorial text-xl font-bold tracking-tight text-foreground"
          >
            {siteConfig.name}
          </Link>
          <IconButton label="Close navigation menu" onClick={onClose} size="sm">
            <X className="h-5 w-5" aria-hidden="true" />
          </IconButton>
        </div>

        <div className="mt-4">
          <SearchBox
            placeholder="Search articles..."
            onNavigate={onClose}
            onClose={onClose}
          />
        </div>

        <nav aria-label="Mobile sections" className="mt-5 flex-1 overflow-y-auto">
          <ul className="flex flex-col divide-y divide-border">
            {primaryNavigation.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  onClick={onClose}
                  className="flex min-h-11 items-center justify-between py-2.5 text-base font-medium text-foreground transition-colors hover:text-accent"
                >
                  <span>{item.label}</span>
                  <span className="text-xs uppercase tracking-widest text-secondary">
                    &rarr;
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-6 border-t border-border pt-4 text-xs text-secondary">
          <p className="font-medium text-foreground">{siteConfig.tagline}</p>
          {siteConfig.isContactEmailConfigured ? (
            <p className="mt-1">{siteConfig.email}</p>
          ) : (
            <p className="mt-1">
              <Link href="/contact" onClick={onClose} className="hover:text-accent">
                Editorial &amp; Contact Enquiries &rarr;
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
