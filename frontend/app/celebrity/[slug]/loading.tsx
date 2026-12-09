import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Skeleton";

export default function CelebrityDetailLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-8 sm:py-12">
        <Container>
          <Skeleton className="h-4 w-48" />
          <div className="mt-6 border border-border bg-surface p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
              <div className="md:col-span-4 lg:col-span-3">
                <Skeleton className="aspect-[3/4] w-full" />
              </div>
              <div className="space-y-4 md:col-span-8 lg:col-span-9">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-10 w-64" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            </div>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
