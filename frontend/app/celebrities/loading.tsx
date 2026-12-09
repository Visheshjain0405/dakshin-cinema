import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";

export default function CelebritiesLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8 sm:py-12">
        <Container>
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-4 h-10 w-64" />
          <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="border border-border bg-surface p-3">
                <Skeleton className="aspect-[3/4] w-full" />
                <Skeleton className="mt-3 h-3 w-20" />
                <Skeleton className="mt-2 h-5 w-3/4" />
              </div>
            ))}
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
