"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

interface SocialShareBarProps {
  title: string;
  url: string;
}

export function SocialShareBar({ title, url }: SocialShareBarProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
    "idle"
  );

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const whatsappHref = `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = url;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (!ok) {
          throw new Error("Copy failed");
        }
      }
      setCopyStatus("copied");
      setTimeout(() => setCopyStatus("idle"), 2500);
    } catch {
      setCopyStatus("error");
      setTimeout(() => setCopyStatus("idle"), 2500);
    }
  };

  return (
    <div
      role="group"
      aria-label="Share this article"
      className="flex flex-wrap items-center gap-2"
    >
      <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        Share
      </span>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on WhatsApp"
        className="inline-flex h-9 items-center justify-center rounded-xs border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground hover:text-accent"
      >
        WhatsApp
      </a>

      <a
        href={facebookHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on Facebook"
        className="inline-flex h-9 items-center justify-center rounded-xs border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground hover:text-accent"
      >
        Facebook
      </a>

      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on X"
        className="inline-flex h-9 items-center justify-center rounded-xs border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground hover:text-accent"
      >
        X
      </a>

      <button
        type="button"
        onClick={handleCopyLink}
        aria-label="Copy article link"
        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xs border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground hover:text-accent cursor-pointer"
      >
        {copyStatus === "copied" ? (
          <>
            <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>Link copied</span>
          </>
        ) : copyStatus === "error" ? (
          <span>Copy failed</span>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copy link</span>
          </>
        )}
      </button>
    </div>
  );
}
