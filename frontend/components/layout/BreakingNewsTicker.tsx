"use client";

import { useState } from "react";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/utils";
import type { TickerItem } from "@/types";

interface BreakingNewsTickerProps {
  items?: TickerItem[];
}

export function BreakingNewsTicker({ items = [] }: BreakingNewsTickerProps) {
  const [paused, setPaused] = useState(false);

  if (!items.length) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Breaking cinema updates"
      className="border-b border-border bg-muted/70 text-foreground"
    >
      <Container className="flex items-center gap-3 py-2">
        <span className="inline-flex shrink-0 items-center gap-1.5 bg-accent px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
          <span
            className="h-1.5 w-1.5 rounded-full bg-white"
            aria-hidden="true"
          />
          Breaking
        </span>

        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div
            className={cn(
              "flex w-max items-center gap-8 whitespace-nowrap animate-ticker",
              paused && "[animation-play-state:paused]"
            )}
          >
            {[...items, ...items].map((item, idx) => (
              <Link
                key={`${item.id}-${idx}`}
                href={item.href}
                className="inline-flex items-center gap-2 text-xs text-foreground transition-colors hover:text-accent"
              >
                <span className="font-semibold uppercase tracking-[0.12em] text-accent">
                  {item.category}
                </span>
                <span className="text-border-strong" aria-hidden="true">
                  &bull;
                </span>
                <span className="font-medium">{item.headline}</span>
              </Link>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          aria-label={paused ? "Resume breaking ticker" : "Pause breaking ticker"}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xs border border-border text-secondary transition-colors hover:border-foreground hover:text-foreground cursor-pointer"
        >
          {paused ? (
            <Play className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Pause className="h-3 w-3" aria-hidden="true" />
          )}
        </button>
      </Container>
    </div>
  );
}
