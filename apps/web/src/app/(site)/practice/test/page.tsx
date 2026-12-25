import { PageHeader } from '@/components/catalog/page-header';
import { AllTopics } from '@/features/practice/components/all-topics';
import { pageMetadata } from '@/features/seo/metadata';

const TITLE = 'Timed Test';

export const metadata = pageMetadata({
  title: 'Timed Backend Engineering Test',
  description:
    'A timed backend test of 10, 20 or 30 questions across languages, databases, Kafka, AWS and system design. See your score, and the topics to go over.',
  path: '/practice/test',
});

export default function TestPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Practice', href: '/practice' }, { label: TITLE }]}
        title={TITLE}
        lede="Questions from every topic, in any order, the way an interview jumps around. You’ll miss some: nobody uses all twelve every day."
      />
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <AllTopics mode="test" />
      </div>
    </>
  );
}
