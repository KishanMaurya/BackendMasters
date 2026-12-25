import { cacheLife } from 'next/cache';
import Link from 'next/link';
import { SectionHeading } from '@/components/catalog/section-heading';
import { CodeFrame } from '@/features/markdown/code-frame';
import { highlightToHtml } from '@/features/markdown/highlighter';
import { RunnableCode } from '@/features/playground/components/runnable-code';
import { EXERCISES } from '@/features/playground/content';
import { HOME_EXAMPLE } from './picks';

const LANGUAGE = 'TypeScript';

/** The code only changes with a deploy. */
async function highlighted(code: string): Promise<string> {
  'use cache';
  cacheLife('max');
  return highlightToHtml(code, 'typescript');
}

export async function PlaygroundSection() {
  const { name, about, tryThis } = HOME_EXAMPLE;
  const code = HOME_EXAMPLE.code.trimEnd();
  const html = await highlighted(code);

  return (
    <section
      aria-labelledby="playground"
      className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-16"
    >
      <div className="space-y-8">
        <SectionHeading
          id="playground"
          eyebrow="Code playground"
          title="Read it, run it, change it."
          description="JavaScript and TypeScript run right here in your browser. Nothing to install, and nothing is sent anywhere."
        />
        <div>
          <h3 className="font-medium">Then write one yourself</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {EXERCISES.length} exercises that check your answer as you go.
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {EXERCISES.map((exercise) => (
              <li key={exercise.id}>
                <Link
                  href={`/playground#${exercise.id}`}
                  className="underline decoration-border underline-offset-4 hover:decoration-primary"
                >
                  {exercise.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="min-w-0">
        <h3 className="font-heading text-lg font-medium">{name}</h3>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          {about} {tryThis}
        </p>
        <RunnableCode code={code} language={LANGUAGE}>
          <CodeFrame code={code} language={LANGUAGE}>
            {/* Our own code, escaped by the highlighter. */}
            <div dangerouslySetInnerHTML={{ __html: html }} />
          </CodeFrame>
        </RunnableCode>
      </div>
    </section>
  );
}
