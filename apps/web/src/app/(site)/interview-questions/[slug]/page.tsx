import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LevelBadge } from '@/components/catalog/difficulty-badge';
import { buttonVariants } from '@/components/ui/button-variants';
import { renderArticle } from '@/features/articles/rendered-article';
import { PracticeMode } from '@/features/interview/components/practice-mode';
import { RememberView } from '@/features/learning/components/remember-view';
import { SaveButton } from '@/features/learning/components/save-button';
import { CompleteButton } from '@/features/progress/components/complete-button';
import {
  interviewHref,
  interviewRandomHref,
  plainPreview,
} from '@/features/interview/listing-params';
import { getInterviewQuestion, getInterviewSlugs } from '@/features/interview/queries';
import { codeFence } from '@/features/markdown/code-fence';
import { JsonLd } from '@/features/seo/json-ld';
import { pageMetadata } from '@/features/seo/metadata';
import { articleData, breadcrumbData } from '@/features/seo/structured-data';
import { env } from '@/lib/env';

/** Blocking, for the same reason as article pages. See docs/ARCHITECTURE.md §6. */
export const instant = false;

/** Cache Components needs at least one param to validate the route at build time. */
const BUILD_PLACEHOLDER = '__placeholder__';
const SEO_DESCRIPTION_LENGTH = 160;

export async function generateStaticParams() {
  const slugs = await getInterviewSlugs();
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: BUILD_PLACEHOLDER }];
}

const describe = (shortAnswer: string) =>
  plainPreview(shortAnswer).slice(0, SEO_DESCRIPTION_LENGTH);

export async function generateMetadata({
  params,
}: PageProps<'/interview-questions/[slug]'>): Promise<Metadata> {
  const question = await getInterviewQuestion((await params).slug);
  if (!question) return {};
  return pageMetadata({
    title: question.title,
    description: describe(question.shortAnswer),
    path: `/interview-questions/${question.slug}`,
    article: { publishedTime: question.publishedAt, modifiedTime: question.updatedAt },
  });
}

async function Markdown({ source }: { source: string }) {
  const { content } = await renderArticle(source);
  return <div className="bm-article">{content}</div>;
}

export default async function InterviewQuestionPage({
  params,
}: PageProps<'/interview-questions/[slug]'>) {
  const { slug } = await params;
  const question = await getInterviewQuestion(slug);
  if (!question) notFound();

  return (
    <>
      <JsonLd
        data={articleData(env.NEXT_PUBLIC_SITE_URL, {
          title: question.title,
          description: describe(question.shortAnswer),
          path: `/interview-questions/${question.slug}`,
          publishedAt: question.publishedAt,
          updatedAt: question.updatedAt,
        })}
      />
      <JsonLd
        data={breadcrumbData(env.NEXT_PUBLIC_SITE_URL, [
          { name: 'Home', path: '/' },
          { name: 'Interview questions', path: '/interview-questions' },
          { name: question.title, path: `/interview-questions/${question.slug}` },
        ])}
      />
      <RememberView kind="question" slug={question.slug} title={question.title} />
      <header className="border-b">
        <div className="mx-auto max-w-4xl space-y-4 px-4 py-10 sm:px-6 sm:py-14">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
              <li>
                <Link href="/interview-questions" className="hover:text-foreground">
                  Interview questions
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link
                  href={interviewHref({ technology: question.technology })}
                  className="hover:text-foreground"
                >
                  {question.technology}
                </Link>
              </li>
            </ol>
          </nav>
          <h1 className="text-3xl leading-[1.15] font-semibold tracking-tight sm:text-5xl">
            {question.title}
          </h1>
          <p className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
            {question.topic}
            {question.interviewCategory && (
              <>
                <span aria-hidden>·</span>
                {question.interviewCategory}
              </>
            )}
            <LevelBadge level={question.level} />
          </p>
          <SaveButton kind="question" slug={question.slug} title={question.title} />
        </div>
      </header>

      <div className="mx-auto w-full max-w-4xl space-y-12 px-4 py-10 sm:px-6 sm:py-14">
        <PracticeMode slug={question.slug}>
          <section
            aria-labelledby="short-answer"
            className="space-y-3 rounded-xl border-l-2 border-primary bg-card p-5"
          >
            <h2 id="short-answer" className="font-mono text-xs tracking-widest uppercase">
              Short answer
            </h2>
            <Markdown source={question.shortAnswer} />
          </section>

          {question.detailedExplanation && (
            <section aria-labelledby="detail" className="space-y-3">
              <h2 id="detail" className="text-2xl font-semibold tracking-tight">
                Detailed explanation
              </h2>
              <Markdown source={question.detailedExplanation} />
            </section>
          )}

          {question.practicalExample && (
            <section aria-labelledby="practical" className="space-y-3">
              <h2 id="practical" className="text-2xl font-semibold tracking-tight">
                Practical example
              </h2>
              <Markdown source={question.practicalExample} />
            </section>
          )}

          {question.codeExample && (
            <section aria-labelledby="code" className="space-y-3">
              <h2 id="code" className="text-2xl font-semibold tracking-tight">
                Code example
              </h2>
              <Markdown source={codeFence(question.codeExample, question.codeLanguage ?? '')} />
            </section>
          )}

          {question.sources.length > 0 && (
            <section aria-labelledby="sources" className="space-y-3">
              <h2 id="sources" className="font-mono text-xs tracking-widest uppercase">
                Sources
              </h2>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
                {question.sources.map((source) => (
                  <li key={source.url}>
                    <a
                      href={source.url}
                      rel="noopener noreferrer nofollow"
                      target="_blank"
                      className="underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-primary"
                    >
                      {source.title}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </PracticeMode>

        {question.related.length > 0 && (
          <section aria-labelledby="related" className="space-y-3">
            <h2 id="related" className="text-2xl font-semibold tracking-tight">
              Related questions
            </h2>
            <ul className="divide-y rounded-xl border bg-card">
              {question.related.map((related) => (
                <li key={related.id}>
                  <Link
                    href={`/interview-questions/${related.slug}`}
                    className="flex flex-wrap items-center justify-between gap-2 p-4 transition-colors duration-(--motion-fast) hover:bg-muted/50"
                  >
                    {related.title}
                    <LevelBadge level={related.level} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <CompleteButton
          kind="question"
          slug={question.slug}
          track="interview-questions"
          className="border-t pt-8"
        />

        <nav aria-label="Keep practising" className="flex flex-wrap gap-2">
          {/* Plain links, so the random pick isn't prefetched and repeated. */}
          <a
            href={interviewRandomHref({ level: question.level })}
            className={buttonVariants({ size: 'lg' })}
          >
            Another {question.level} question
          </a>
          <Link
            href={interviewHref({ topic: question.topic })}
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            More on {question.topic}
          </Link>
        </nav>
      </div>
    </>
  );
}
