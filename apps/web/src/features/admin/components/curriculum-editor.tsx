'use client';

import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { useState } from 'react';
import {
  CATEGORY_SLUGS,
  moduleLabel,
  type AdminCurriculumModule,
  type CategorySlug,
  type CurriculumArticleOption,
  type CurriculumModuleInput,
} from '@backendmasters/shared';
import { buttonVariants } from '@/components/ui/button-variants';
import { getCategory } from '@/features/catalog/categories';
import { cn } from '@/lib/utils';
import {
  deleteCurriculumModule,
  publishCurriculumModule,
  saveCurriculumModule,
  unpublishCurriculumModule,
} from '../learning-actions';
import { move } from '../reorder';
import { curriculumModuleSchema } from '../schemas';
import { slugify } from '../slugify';
import { ConfirmButton } from './confirm-button';
import { Field, INPUT_CLASS } from './field';
import { LearningEditorHeader } from './learning-editor-header';
import { StateBadge } from './state-badge';
import { useLearningEditor } from './use-learning-editor';

function toInput(module: AdminCurriculumModule | null, nextNumber: number): CurriculumModuleInput {
  return {
    number: module?.number ?? nextNumber,
    slug: module?.slug ?? '',
    title: module?.title ?? '',
    description: module?.description ?? '',
    categorySlug: module?.categorySlug ?? 'hld',
    articleIds: module?.lessons.map((lesson) => lesson.articleId) ?? [],
  };
}

export function CurriculumEditor({
  module: initial,
  articles,
  nextNumber = 1,
}: {
  module: AdminCurriculumModule | null;
  articles: CurriculumArticleOption[];
  nextNumber?: number;
}) {
  const editor = useLearningEditor({
    initial,
    initialInput: toInput(initial, nextNumber),
    schema: curriculumModuleSchema,
    basePath: '/admin/curriculum',
    actions: {
      save: saveCurriculumModule,
      publish: publishCurriculumModule,
      unpublish: unpublishCurriculumModule,
      remove: deleteCurriculumModule,
    },
  });
  const { input, errors, update, record } = editor;
  const [slugEdited, setSlugEdited] = useState(Boolean(initial));
  const [adding, setAdding] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const byId = new Map(articles.map((article) => [article.id, article]));
  const lessons = input.articleIds.map((id) => byId.get(id)).filter((article) => article);
  // An article saved in this module still reports this module's number until the next load.
  const elsewhere = (article: CurriculumArticleOption) =>
    article.moduleNumber !== null && article.moduleNumber !== record?.number;
  const available = articles.filter((article) => !input.articleIds.includes(article.id));

  function focusLater(id: string) {
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  function moveLesson(index: number, to: number, title: string, button: 'up' | 'down') {
    const ids = move(input.articleIds, index, to);
    update('articleIds', ids);
    setAnnouncement(`Moved “${title}” to lesson ${to + 1} of ${ids.length}.`);
    // Keep focus on the lesson that moved. At either end, the other button is the one left.
    const atEdge = button === 'up' ? to === 0 : to === ids.length - 1;
    const id = ids[to] as string;
    focusLater(`lesson-${id}-${atEdge ? (button === 'up' ? 'down' : 'up') : button}`);
  }

  function removeLesson(index: number, title: string) {
    const ids = input.articleIds.filter((_, position) => position !== index);
    update('articleIds', ids);
    setAnnouncement(`Removed “${title}”.`);
    focusLater('add-lesson');
  }

  function addLesson() {
    const article = byId.get(adding);
    if (!article) return;
    update('articleIds', [...input.articleIds, article.id]);
    setAdding('');
    setAnnouncement(`Added “${article.title}” as lesson ${input.articleIds.length + 1}.`);
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        editor.save();
      }}
      className="space-y-6"
    >
      <LearningEditorHeader
        title={record ? `Edit ${moduleLabel(record.number).toLowerCase()}` : 'New module'}
        status={record?.status ?? 'draft'}
        liveHref={
          record?.status === 'published' && record.lessons.some((l) => l.state === 'published')
            ? `/curriculum/${record.slug}`
            : record?.status === 'published'
              ? '/curriculum'
              : undefined
        }
        dirty={editor.dirty}
        busy={editor.pending}
        message={editor.message}
        onPublish={editor.publish}
        onUnpublish={editor.unpublish}
      />

      <div className="grid gap-4 md:grid-cols-[8rem_1fr_1fr]">
        <Field id="number" label="Number" error={errors.number} hint="Sets the order">
          <input
            id="number"
            type="number"
            min={1}
            max={99}
            value={Number.isNaN(input.number) ? '' : input.number}
            onChange={(event) => update('number', event.target.valueAsNumber)}
            aria-invalid={Boolean(errors.number)}
            className={INPUT_CLASS}
          />
        </Field>
        <Field id="title" label="Title" error={errors.title}>
          <input
            id="title"
            value={input.title}
            onChange={(event) => {
              update('title', event.target.value);
              if (!slugEdited && !record) update('slug', slugify(event.target.value));
            }}
            aria-invalid={Boolean(errors.title)}
            className={INPUT_CLASS}
          />
        </Field>
        <Field id="slug" label="Slug" error={errors.slug} hint={`/curriculum/${input.slug || '…'}`}>
          <input
            id="slug"
            value={input.slug}
            onChange={(event) => {
              setSlugEdited(true);
              update('slug', event.target.value);
            }}
            aria-invalid={Boolean(errors.slug)}
            className={cn(INPUT_CLASS, 'font-mono')}
          />
        </Field>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
        <Field
          id="description"
          label="Description"
          error={errors.description}
          hint="One or two sentences on the module's card and page."
        >
          <textarea
            id="description"
            rows={3}
            value={input.description}
            onChange={(event) => update('description', event.target.value)}
            aria-invalid={Boolean(errors.description)}
            className={INPUT_CLASS}
          />
        </Field>
        <Field id="categorySlug" label="Track" hint="Gives the module its illustration.">
          <select
            id="categorySlug"
            value={input.categorySlug}
            onChange={(event) => update('categorySlug', event.target.value as CategorySlug)}
            className={INPUT_CLASS}
          >
            {CATEGORY_SLUGS.map((slug) => (
              <option key={slug} value={slug}>
                {getCategory(slug).name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Lessons</legend>
        <p className="text-sm text-muted-foreground">
          Articles, in the order readers should take them. A lesson&apos;s topics are its
          article&apos;s H2 headings. Draft articles stay hidden until they&apos;re published. With
          no published lessons, the module shows as coming soon.
        </p>
        {errors.articleIds && (
          <p role="alert" className="text-sm text-destructive">
            {errors.articleIds}
          </p>
        )}

        {lessons.length > 0 ? (
          <ol className="divide-y rounded-xl border bg-card">
            {lessons.map((lesson, index) => {
              if (!lesson) return null;
              return (
                <li key={lesson.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="w-6 font-mono text-xs text-muted-foreground">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {lesson.title}
                  </span>
                  <StateBadge state={lesson.state} />
                  <div className="flex gap-1">
                    <button
                      type="button"
                      id={`lesson-${lesson.id}-up`}
                      aria-label={`Move “${lesson.title}” up`}
                      disabled={index === 0}
                      onClick={() => moveLesson(index, index - 1, lesson.title, 'up')}
                      className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                    >
                      <ArrowUp aria-hidden className="size-4" />
                    </button>
                    <button
                      type="button"
                      id={`lesson-${lesson.id}-down`}
                      aria-label={`Move “${lesson.title}” down`}
                      disabled={index === lessons.length - 1}
                      onClick={() => moveLesson(index, index + 1, lesson.title, 'down')}
                      className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                    >
                      <ArrowDown aria-hidden className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove “${lesson.title}”`}
                      onClick={() => removeLesson(index, lesson.title)}
                      className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                    >
                      <X aria-hidden className="size-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            No lessons yet.
          </p>
        )}

        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-64 flex-1 space-y-1.5">
            <label htmlFor="add-lesson" className="text-sm font-medium">
              Add an article
            </label>
            <select
              id="add-lesson"
              value={adding}
              onChange={(event) => setAdding(event.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Choose an article…</option>
              {available.map((article) => (
                <option key={article.id} value={article.id} disabled={elsewhere(article)}>
                  {article.title}
                  {article.state !== 'published' ? ` (${article.state})` : ''}
                  {elsewhere(article) ? ` — in module ${article.moduleNumber}` : ''}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={addLesson}
            disabled={!adding}
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            <Plus aria-hidden className="size-4" />
            Add lesson
          </button>
        </div>
        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </fieldset>

      {record && (
        <ConfirmButton
          label="Delete module"
          title="Delete this module?"
          description={`“${record.title}” will be permanently deleted. Its articles are kept. This can't be undone.`}
          confirmLabel="Delete permanently"
          disabled={editor.pending}
          onConfirm={editor.remove}
        />
      )}
    </form>
  );
}
