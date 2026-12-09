"use client";

import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { ErrorState } from "@/components/ui/ErrorState";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-16">
        <Container size="narrow">
          <ErrorState
            title="Something went wrong"
            description="An unexpected error occurred while rendering this page. Please try again or return to the homepage."
          />
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-10 items-center justify-center rounded-xs bg-foreground px-5 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-white cursor-pointer"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-xs border border-border-strong px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground"
            >
              Return to Home
            </Link>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
