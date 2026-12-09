import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 items-center py-20">
        <Container size="narrow" className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            404 &bull; Page Not Found
          </p>
          <h1 className="mt-3 font-editorial text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            The reel you are looking for is missing.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-secondary">
            The page may have moved or is not part of the current edition.
            Return to the front page, browse our latest stories, or search the
            archive.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-xs bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-accent hover:text-white"
            >
              Return to Home
            </Link>
            <Link
              href="/category/all"
              className="inline-flex h-11 items-center justify-center rounded-xs border border-border-strong px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground"
            >
              Latest News
            </Link>
            <Link
              href="/search"
              className="inline-flex h-11 items-center justify-center rounded-xs border border-border-strong px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground"
            >
              Search
            </Link>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
