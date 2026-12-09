import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { Divider } from "@/components/ui/Divider";
import { NewsCardSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function CategoryLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8 sm:py-12">
        <Container>
          <Skeleton className="h-4 w-40" />
          <div className="mt-6 border-b-2 border-foreground pb-6">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-10 w-64" />
            <Skeleton className="mt-3 h-5 w-full max-w-2xl" />
          </div>

          <div className="mt-8 border border-border bg-surface">
            <Skeleton className="aspect-[16/10] w-full" />
            <div className="p-6 sm:p-8">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="mt-3 h-8 w-3/4" />
              <Skeleton className="mt-3 h-4 w-full" />
            </div>
          </div>

          <Divider className="my-10" />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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
