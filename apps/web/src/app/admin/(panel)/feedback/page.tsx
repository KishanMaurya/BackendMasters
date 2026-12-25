import type { Metadata } from 'next';
import Link from 'next/link';
import {
  contentPath,
  FEEDBACK_REASON_LABELS,
  FEEDBACK_REASONS,
  type ArticleFeedbackSummary,
} from '@backendmasters/shared';
import { loadAdmin } from '@/features/admin/api';

export const metadata: Metadata = { title: 'Feedback' };

export const instant = false;

function reasonsOf({ reasons }: ArticleFeedbackSummary): string {
  return FEEDBACK_REASONS.filter((reason) => reasons[reason] > 0)
    .toSorted((a, b) => reasons[b] - reasons[a])
    .map((reason) => `${FEEDBACK_REASON_LABELS[reason]}: ${reasons[reason]}`)
    .join(', ');
}

export default async function AdminFeedbackPage() {
  const articles = await loadAdmin<ArticleFeedbackSummary[]>('/admin/feedback');

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Feedback</h1>
        <p className="text-sm text-muted-foreground">
          Answers to “Was this article helpful?”, the ones that most often didn’t help first.
        </p>
      </header>
      {articles.length > 0 ? (
        <div
          className="overflow-x-auto rounded-xl border bg-card"
          tabIndex={0}
          role="group"
          aria-label="Feedback, scrollable"
        >
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b font-mono text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="p-4 font-normal">
                  Article
                </th>
                <th scope="col" className="p-4 text-right font-normal">
                  Yes
                </th>
                <th scope="col" className="p-4 text-right font-normal">
                  No
                </th>
                <th scope="col" className="p-4 font-normal">
                  Why not
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {articles.map((article) => (
                <tr key={article.articleId}>
                  <th scope="row" className="p-4 font-medium">
                    <Link href={contentPath('article', article.slug)} className="hover:underline">
                      {article.title}
                    </Link>
                  </th>
                  <td className="p-4 text-right tabular-nums">{article.helpful}</td>
                  <td className="p-4 text-right tabular-nums">{article.notHelpful}</td>
                  <td className="p-4 text-muted-foreground">{reasonsOf(article)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          No answers yet. Readers are asked at the end of each article.
        </p>
      )}
    </div>
  );
}
