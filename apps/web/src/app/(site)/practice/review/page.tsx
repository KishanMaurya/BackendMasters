import { PageHeader } from '@/components/catalog/page-header';
import { AllTopics } from '@/features/practice/components/all-topics';
import { pageMetadata } from '@/features/seo/metadata';

const TITLE = 'Your flashcards';

/** Empty until the reader has started some cards, so there's nothing here for a search engine. */
export const metadata = pageMetadata({
  title: TITLE,
  description: 'The flashcards you’ve started, on the day each one is due.',
  path: '/practice/review',
  noindex: true,
});

export default function ReviewPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Practice', href: '/practice' }, { label: TITLE }]}
        title={TITLE}
        lede="Cards you’ve started, missed in a quiz or bookmarked, from every topic. They’re kept in this browser."
      />
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <AllTopics mode="review" />
      </div>
    </>
  );
}
