import type { ReactNode } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { Breadcrumb } from "@/components/news/Breadcrumb";

interface EditorialPageShellProps {
  breadcrumbLabel: string;
  eyebrow: string;
  title: string;
  lead: string;
  children: ReactNode;
}

export function EditorialPageShell({
  breadcrumbLabel,
  eyebrow,
  title,
  lead,
  children,
}: EditorialPageShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 py-8 sm:py-12">
        <Container size="narrow">
          <Breadcrumb currentLabel={breadcrumbLabel} />

          <header className="border-b-2 border-foreground pb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              {eyebrow}
            </p>
            <h1 className="mt-2 font-editorial text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              {title}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-secondary sm:text-lg">
              {lead}
            </p>
          </header>

          <div className="article-prose mt-8">{children}</div>
        </Container>
      </main>

      <Footer />
    </div>
  );
}
