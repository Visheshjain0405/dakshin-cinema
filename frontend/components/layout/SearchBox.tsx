"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Film, Loader2, Search, X } from "lucide-react";
import { fetchSearchSuggestions, normalizeSearchQuery } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { NewsArticle } from "@/types";

interface SearchBoxProps {
  initialQuery?: string;
  autoFocus?: boolean;
  placeholder?: string;
  onNavigate?: () => void;
  onClose?: () => void;
  className?: string;
}

export function SearchBox({
  initialQuery = "",
  autoFocus = false,
  placeholder = "Search cinema news, actors, OTT, reviews...",
  onNavigate,
  onClose,
  className,
}: SearchBoxProps) {
  const router = useRouter();
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const lastFetchedQueryRef = useRef<string>("");

  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<NewsArticle[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const normalized = normalizeSearchQuery(query);

    if (normalized.length < 2) {
      setSuggestions([]);
      setIsLoading(false);
      setHasSearched(false);
      setErrorMessage(null);
      setActiveIndex(-1);
      lastFetchedQueryRef.current = "";
      return;
    }

    if (normalized === lastFetchedQueryRef.current) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const results = await fetchSearchSuggestions(
          normalized,
          controller.signal
        );
        lastFetchedQueryRef.current = normalized;
        setSuggestions(results.slice(0, 5));
        setHasSearched(true);
        setDropdownOpen(true);
        setActiveIndex(-1);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setSuggestions([]);
        setHasSearched(true);
        setErrorMessage("Suggestions unavailable right now.");
        setDropdownOpen(true);
      } finally {
        setIsLoading(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const navigateToSearch = (rawTerm: string) => {
    const normalized = normalizeSearchQuery(rawTerm);
    if (!normalized) return;
    setDropdownOpen(false);
    onNavigate?.();
    router.push(`/search?q=${encodeURIComponent(normalized)}`);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      const selected = suggestions[activeIndex];
      setDropdownOpen(false);
      onNavigate?.();
      router.push(`/news/${selected.slug}`);
      return;
    }
    navigateToSearch(query);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setDropdownOpen(false);
      setActiveIndex(-1);
      onClose?.();
      return;
    }

    if (!dropdownOpen || suggestions.length === 0) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1
      );
    }
  };

  const clearInput = () => {
    setQuery("");
    setSuggestions([]);
    setHasSearched(false);
    setErrorMessage(null);
    setActiveIndex(-1);
    lastFetchedQueryRef.current = "";
    inputRef.current?.focus();
  };

  const normalized = normalizeSearchQuery(query);
  const showDropdown =
    dropdownOpen &&
    normalized.length >= 2 &&
    (isLoading || hasSearched || Boolean(errorMessage));

  return (
    <div className={cn("relative w-full", className)}>
      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Search Dakshin Cinema"
        className="flex items-center border border-border-strong bg-surface focus-within:border-foreground"
      >
        <Search
          className="ml-3 h-4 w-4 shrink-0 text-secondary"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          name="q"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setDropdownOpen(true);
          }}
          onFocus={() => {
            if (normalized.length >= 2) {
              setDropdownOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Search articles"
          role="combobox"
          aria-autocomplete="list"
          aria-controls={showDropdown ? listboxId : undefined}
          aria-expanded={showDropdown}
          autoComplete="off"
          className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground placeholder:text-secondary focus:outline-none"
        />

        {query && (
          <button
            type="button"
            onClick={clearInput}
            aria-label="Clear search query"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-secondary transition-colors hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <button
          type="submit"
          aria-label="Submit search"
          className="inline-flex h-11 shrink-0 items-center justify-center bg-foreground px-4 text-xs font-semibold uppercase tracking-[0.14em] text-background transition-colors hover:bg-accent hover:text-white cursor-pointer"
        >
          Search
        </button>
      </form>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Search suggestions"
          className="absolute inset-x-0 top-full z-50 mt-1 max-h-96 overflow-y-auto border border-border-strong bg-surface"
        >
          {isLoading ? (
            <div className="flex items-center gap-2.5 px-4 py-3 text-xs text-secondary">
              <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
              <span>Searching published articles...</span>
            </div>
          ) : errorMessage ? (
            <p className="px-4 py-3 text-xs text-secondary">{errorMessage}</p>
          ) : suggestions.length === 0 ? (
            <div className="px-4 py-3 text-xs text-secondary">
              No matching articles found for &ldquo;{normalized}&rdquo;.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {suggestions.map((article, index) => {
                const isActive = index === activeIndex;
                return (
                  <li key={article.id} role="option" aria-selected={isActive}>
                    <Link
                      href={`/news/${article.slug}`}
                      onClick={() => {
                        setDropdownOpen(false);
                        onNavigate?.();
                      }}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 transition-colors",
                        isActive ? "bg-muted" : "hover:bg-muted/70"
                      )}
                    >
                      <div className="relative h-12 w-16 shrink-0 overflow-hidden border border-border bg-muted">
                        {article.image?.url ? (
                          <Image
                            src={article.image.url}
                            alt={article.image.alt || article.title}
                            fill
                            loading="lazy"
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Film
                              className="h-4 w-4 text-secondary/70"
                              aria-hidden="true"
                            />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                          {article.categoryName}
                        </p>
                        <p className="mt-0.5 line-clamp-2 font-editorial text-sm font-semibold leading-snug text-foreground">
                          {article.title}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
              <li>
                <button
                  type="button"
                  onClick={() => navigateToSearch(query)}
                  className="flex w-full items-center justify-between bg-muted/40 px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-[0.12em] text-accent transition-colors hover:bg-muted cursor-pointer"
                >
                  <span>View all results for &ldquo;{normalized}&rdquo;</span>
                  <span>&rarr;</span>
                </button>
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
