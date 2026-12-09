import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { NewsCardSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function SearchLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8 sm:py-12">
        <Container>
          <Skeleton className="h-4 w-32" />
          <div className="mt-6 border-b-2 border-foreground pb-6">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-3 h-10 w-80 max-w-full" />
            <Skeleton className="mt-5 h-11 w-full max-w-2xl" />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <NewsCardSkeleton />
            <NewsCardSkeleton />
            <NewsCardSkeleton />
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
