import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { Divider } from "@/components/ui/Divider";
import { NewsCardSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8 sm:py-12">
        <Container>
          {/* Hero Skeleton */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="border border-border bg-surface lg:col-span-8">
              <Skeleton className="aspect-[16/10] w-full" />
              <div className="p-6 sm:p-8">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="mt-4 h-9 w-11/12" />
                <Skeleton className="mt-2 h-9 w-3/4" />
                <Skeleton className="mt-4 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-5/6" />
              </div>
            </div>

            <div className="border border-border bg-surface p-6 lg:col-span-4">
              <Skeleton className="h-6 w-36" />
              <div className="mt-6 space-y-5">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="flex gap-4">
                    <Skeleton className="h-20 w-24 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-4/5" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <Divider className="my-12" />

          {/* Latest News Skeleton */}
          <Skeleton className="h-8 w-48" />
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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
