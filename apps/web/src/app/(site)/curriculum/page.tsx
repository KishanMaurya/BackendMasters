import type { CurriculumModuleSummary } from '@backendmasters/shared';
import { PageHeader } from '@/components/catalog/page-header';
import { ModuleCard } from '@/features/curriculum/components/module-card';
import { isReady } from '@/features/curriculum/curriculum';
import { getCurriculum } from '@/features/curriculum/queries';
import { JsonLd } from '@/features/seo/json-ld';
import { pageMetadata } from '@/features/seo/metadata';
import { breadcrumbData } from '@/features/seo/structured-data';
import { env } from '@/lib/env';

export const metadata = pageMetadata({
  title: 'Curriculum',
  description:
    'Backend engineering in order: numbered modules of lessons, from scaling a service to whole-system design walkthroughs.',
  path: '/curriculum',
});

function summary(modules: CurriculumModuleSummary[]): string {
  const open = modules.filter(isReady);
  const lessons = open.reduce((sum, module) => sum + module.lessons.length, 0);
  if (open.length === 0) return 'The first modules are being written.';
  return `${open.length} of ${modules.length} modules are open, with ${lessons} lesson${lessons === 1 ? '' : 's'} so far. Work through them in order, or start wherever you need.`;
}

export default async function CurriculumPage() {
  const modules = await getCurriculum();

  return (
    <>
      <JsonLd
        data={breadcrumbData(env.NEXT_PUBLIC_SITE_URL, [
          { name: 'Home', path: '/' },
          { name: 'Curriculum', path: '/curriculum' },
        ])}
      />
      <PageHeader
        crumbs={[{ label: 'Curriculum' }]}
        title="Curriculum"
        lede={modules ? summary(modules) : 'Backend engineering in order, one module at a time.'}
      />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        {modules === null ? (
          <p role="status" className="text-sm text-muted-foreground">
            The curriculum can&apos;t be loaded right now. Please try again in a moment.
          </p>
        ) : modules.length === 0 ? (
          <p className="text-muted-foreground">The first modules are being written.</p>
        ) : (
          <ol className="grid gap-6 md:grid-cols-2">
            {modules.map((module) => (
              <li key={module.slug}>
                <ModuleCard module={module} />
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}
