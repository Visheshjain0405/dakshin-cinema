import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Clock, Film, RefreshCw, User } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Container } from "@/components/ui/Container";
import { Divider } from "@/components/ui/Divider";
import { ErrorState } from "@/components/ui/ErrorState";
import { Breadcrumb } from "@/components/news/Breadcrumb";
import { SocialShareBar } from "@/components/news/SocialShareBar";
import { TableOfContents } from "@/components/news/TableOfContents";
import { ReadingProgressBar } from "@/components/news/ReadingProgressBar";
import { ArticleSidebar } from "@/components/news/ArticleSidebar";
import { RelatedArticlesSection } from "@/components/news/RelatedArticlesSection";
import {
  ApiClientError,
  fetchPublicCategories,
  fetchPublishedArticleBySlug,
  fetchPublishedNews,
  getRelatedArticles,
} from "@/lib/api";
import { processArticleHtml } from "@/lib/articleHtml";
import {
  buildArticleJsonLd,
  buildArticleMetadata,
  resolveArticleUrl,
  safeSerializeJsonLd,
} from "@/lib/articleSeo";
import { formatEditorialDate } from "@/lib/utils";
import type { CategorySummary, NewsArticle } from "@/types";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const article = await fetchPublishedArticleBySlug(slug);
    if (!article) {
      return {
        title: "Article Not Found",
        robots: { index: false, follow: false },
      };
    }
    return buildArticleMetadata(article);
  } catch {
    return {
      title: "Article Unavailable",
      robots: { index: false, follow: false },
    };
  }
}

export default async function ArticleDetailPage({ params }: ArticlePageProps) {
  const { slug } = await params;

  let article: NewsArticle | null = null;
  let fetchError: ApiClientError | null = null;

  try {
    article = await fetchPublishedArticleBySlug(slug);
  } catch (error) {
    fetchError =
      error instanceof ApiClientError
        ? error
        : new ApiClientError("Unable to load article", 500);
  }

  if (fetchError) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 py-12">
          <Container>
            <ErrorState
              statusCode={fetchError.status}
              title="Unable to load this article"
              description={fetchError.message}
            />
          </Container>
        </main>
        <Footer />
      </div>
    );
  }

  if (!article) {
    notFound();
  }

  const [poolArticles, categories] = await Promise.all([
    fetchPublishedNews({ page: 1, limit: 24 }).catch(() => [] as NewsArticle[]),
    fetchPublicCategories().catch(() => [] as CategorySummary[]),
  ]);

  const relatedArticles = getRelatedArticles(article, poolArticles, 4);
  const latestArticles = poolArticles
    .filter((item) => item.id !== article.id && item.slug !== article.slug)
    .slice(0, 4);

  const { sanitizedHtml, headings } = processArticleHtml(article.content);
  const articleUrl = resolveArticleUrl(article);
  const publishedLabel = formatEditorialDate(article.publishedAt);
  const updatedLabel =
    article.updatedAt &&
    formatEditorialDate(article.updatedAt) !== publishedLabel
      ? formatEditorialDate(article.updatedAt)
      : "";

  const { newsArticleSchema, breadcrumbSchema } = buildArticleJsonLd(article);

  return (
    <div className="flex min-h-screen flex-col">
      <ReadingProgressBar />
      <Header />

      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeSerializeJsonLd(newsArticleSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeSerializeJsonLd(breadcrumbSchema),
        }}
      />

      <main className="flex-1 py-8 sm:py-12">
        <Container>
          <Breadcrumb
            categoryName={article.categoryName}
            categorySlug={article.categorySlug}
            articleTitle={article.title}
          />

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Main Article Column */}
            <article className="min-w-0 lg:col-span-8">
              <header>
                <Link
                  href={`/category/${article.categorySlug}`}
                  className="inline-block text-xs font-semibold uppercase tracking-[0.18em] text-accent hover:underline underline-offset-4"
                >
                  {article.categoryName}
                </Link>

                <h1 className="mt-3 font-editorial text-[1.75rem] font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-[2.625rem]">
                  {article.title}
                </h1>

                {article.excerpt && (
                  <p className="mt-4 text-base leading-relaxed text-secondary sm:text-lg">
                    {article.excerpt}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-border py-3.5 text-xs text-secondary">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <User className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    By {article.author}
                  </span>

                  {publishedLabel && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <time dateTime={article.publishedAt}>
                        Published {publishedLabel}
                      </time>
                    </span>
                  )}

                  {updatedLabel && (
                    <span className="inline-flex items-center gap-1.5">
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <time dateTime={article.updatedAt}>
                        Updated {updatedLabel}
                      </time>
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {article.readTime}
                  </span>
                </div>

                <div className="mt-4">
                  <SocialShareBar title={article.title} url={articleUrl} />
                </div>
              </header>

              {/* Featured Image */}
              <figure className="mt-6">
                <div className="relative aspect-[16/9] w-full overflow-hidden border border-border bg-muted">
                  {article.image?.url ? (
                    <Image
                      src={article.image.url}
                      alt={article.image.alt || article.title}
                      fill
                      priority
                      fetchPriority="high"
                      sizes="(max-width: 1024px) 100vw, 66vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted/80 px-6 text-center">
                      <Film
                        className="h-8 w-8 text-secondary/70"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium uppercase tracking-[0.18em] text-secondary">
                        Dakshin Cinema Editorial
                      </span>
                    </div>
                  )}
                </div>
                {article.image?.caption && (
                  <figcaption className="mt-2 text-xs text-secondary">
                    {article.image.caption}
                  </figcaption>
                )}
              </figure>

              {/* Mobile Collapsible TOC */}
              {headings.length > 0 && (
                <div className="mt-6 lg:hidden">
                  <TableOfContents headings={headings} />
                </div>
              )}

              {/* Sanitized Article Body */}
              <div
                className="article-prose mt-8"
                dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
              />

              {/* Related Movies & Celebrities */}
              {((article.relatedMovies && article.relatedMovies.length > 0) ||
                (article.relatedCelebrities &&
                  article.relatedCelebrities.length > 0)) && (
                <div className="mt-10 border-t border-border pt-6 space-y-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
                    In This Story
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {article.relatedMovies?.map((movie) => (
                      <Link
                        key={`rel-movie-${movie.id}`}
                        href={`/movie/${movie.slug}`}
                        className="inline-flex items-center border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-foreground hover:text-accent"
                      >
                        {movie.title}
                      </Link>
                    ))}
                    {article.relatedCelebrities?.map((celeb) => (
                      <Link
                        key={`rel-celeb-${celeb.id}`}
                        href={`/celebrity/${celeb.slug}`}
                        className="inline-flex items-center border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-foreground hover:text-accent"
                      >
                        {celeb.displayName}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags */}
              {article.tags.length > 0 && (
                <div className="mt-10 border-t border-border pt-6">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
                    Topics
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {article.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-8 border-t border-border pt-6">
                <SocialShareBar title={article.title} url={articleUrl} />
              </div>
            </article>

            {/* Desktop Sidebar (moves below on mobile) */}
            <div className="lg:col-span-4">
              <ArticleSidebar
                headings={headings}
                relatedArticles={relatedArticles}
                latestArticles={latestArticles}
                categories={categories}
              />
            </div>
          </div>

          <Divider className="my-12 sm:my-16" />

          {/* Related Articles Grid */}
          <RelatedArticlesSection
            articles={relatedArticles.slice(0, 3)}
            categoryName={article.categoryName}
            categorySlug={article.categorySlug}
          />
        </Container>
      </main>

      <Footer />
    </div>
  );
}
