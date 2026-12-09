"use client";

import { useEffect, useState } from "react";
import { ChevronDown, List } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TocItem } from "@/types";

interface TableOfContentsProps {
  headings: TocItem[];
}

export function TableOfContents({ headings }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id || "");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!headings.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
            break;
          }
        }
      },
      {
        rootMargin: "-110px 0px -65% 0px",
        threshold: 0.1,
      }
    );

    for (const heading of headings) {
      const el = document.getElementById(heading.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  if (!headings.length) {
    return null;
  }

  const handleItemClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    event.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveId(id);
      setMobileOpen(false);
      window.history.replaceState(null, "", `#${id}`);
    }
  };

  const renderList = () => (
    <ol className="space-y-2 text-sm">
      {headings.map((item) => {
        const isActive = activeId === item.id;
        return (
          <li
            key={item.id}
            className={cn(item.level === 3 && "pl-4")}
          >
            <a
              href={`#${item.id}`}
              onClick={(e) => handleItemClick(e, item.id)}
              className={cn(
                "block border-l-2 py-0.5 pl-3 leading-snug transition-colors",
                isActive
                  ? "border-accent font-semibold text-accent"
                  : "border-transparent text-secondary hover:border-border-strong hover:text-foreground"
              )}
            >
              {item.text}
            </a>
          </li>
        );
      })}
    </ol>
  );

  return (
    <nav aria-label="Table of contents" className="border border-border bg-surface">
      {/* Mobile collapsible header */}
      <button
        type="button"
        onClick={() => setMobileOpen((prev) => !prev)}
        aria-expanded={mobileOpen}
        className="flex w-full items-center justify-between px-4 py-3 text-left lg:hidden cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-foreground">
          <List className="h-4 w-4 text-accent" aria-hidden="true" />
          In This Article
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-secondary transition-transform",
            mobileOpen && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {mobileOpen && (
        <div className="border-t border-border px-4 py-3 lg:hidden">
          {renderList()}
        </div>
      )}

      {/* Desktop always-visible TOC */}
      <div className="hidden p-5 lg:block">
        <div className="mb-3 border-b border-border pb-2.5">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            In This Article
          </p>
        </div>
        {renderList()}
      </div>
    </nav>
  );
}
