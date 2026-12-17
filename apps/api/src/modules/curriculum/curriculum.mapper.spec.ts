import { ConflictException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { lessonTopics, moduleLabel } from '@backendmasters/shared';
import { curriculumWriteFailure } from '../admin/curriculum/admin-curriculum.repository.js';
import {
  toLessonContext,
  toModuleDetail,
  toModuleSummary,
  toPublishedModule,
  type PublicModuleRow,
  type PublishedModule,
} from './curriculum.mapper.js';

function lessonRow(slug: string, position: number, content = '## One\n## Two', minutes = 5) {
  return {
    position,
    articles: {
      slug,
      title: slug.toUpperCase(),
      description: '',
      content,
      reading_time_minutes: minutes,
      difficulty: null,
    },
  };
}

function moduleRow(
  position: number,
  lessons: PublicModuleRow['curriculum_lessons'],
): PublicModuleRow {
  return {
    position,
    slug: `module-${position}`,
    title: `Module ${position}`,
    description: '',
    categories: { slug: 'hld' },
    curriculum_lessons: lessons,
  };
}

const MODULES: PublishedModule[] = [
  moduleRow(1, [lessonRow('b', 2, '## Only', 3), lessonRow('a', 1)]),
  moduleRow(2, []),
  moduleRow(3, [lessonRow('c', 1)]),
].map(toPublishedModule);

describe('curriculum mapper', () => {
  it('orders lessons and totals topics and minutes', () => {
    expect(toModuleSummary(MODULES[0] as PublishedModule)).toMatchObject({
      number: 1,
      lessons: [
        { slug: 'a', title: 'A' },
        { slug: 'b', title: 'B' },
      ],
      topicCount: 3,
      minutes: 8,
    });
  });

  it('links a module to its neighbours, skipping ones with no lessons', () => {
    const first = toModuleDetail(MODULES, 'module-1');
    expect(first?.previous).toBeNull();
    expect(first?.next?.slug).toBe('module-3');
    expect(toModuleDetail(MODULES, 'module-3')?.previous?.slug).toBe('module-1');
    expect(toModuleDetail(MODULES, 'missing')).toBeNull();
  });

  it('places a lesson, and hands the last one on to the next module with lessons', () => {
    expect(toLessonContext(MODULES, 'a')).toMatchObject({
      number: 1,
      total: 2,
      previous: null,
      next: { slug: 'b' },
      nextModule: null,
    });
    expect(toLessonContext(MODULES, 'b')).toMatchObject({
      number: 2,
      next: null,
      nextModule: { slug: 'module-3' },
    });
    expect(toLessonContext(MODULES, 'c')?.nextModule).toBeNull();
    expect(toLessonContext(MODULES, 'not-a-lesson')).toBeNull();
  });
});

describe('lessonTopics', () => {
  it('reads H2 headings as plain text, ignoring code blocks and other levels', () => {
    const markdown = [
      '# Title',
      '## The **problem**',
      'Text',
      '```markdown',
      '## Not a heading',
      '```',
      '### A subsection',
      '## Using `Redis` and [locks](https://example.com) ##',
      '~~~',
      '## Also not',
      '~~~',
      '##No space is not a heading',
    ].join('\n');
    expect(lessonTopics(markdown)).toEqual(['The problem', 'Using Redis and locks']);
  });

  it('labels modules with two digits', () => {
    expect(moduleLabel(1)).toBe('Module 01');
    expect(moduleLabel(12)).toBe('Module 12');
  });
});

describe('curriculumWriteFailure', () => {
  it.each([
    [{ code: 'BM422', message: 'An article is listed twice' }, UnprocessableEntityException],
    [{ code: 'BM404', message: 'x' }, NotFoundException],
    [{ code: 'BM409', message: 'x' }, ConflictException],
    [
      {
        code: '23505',
        message: 'duplicate key value violates unique constraint "curriculum_modules_position_key"',
      },
      ConflictException,
    ],
  ])('maps %j', (error, type) => {
    expect(curriculumWriteFailure('Saving', error)).toBeInstanceOf(type);
  });

  it('names the problem with the number', () => {
    expect(
      curriculumWriteFailure('Saving', {
        code: '23505',
        message: 'duplicate key value violates unique constraint "curriculum_modules_position_key"',
      }).message,
    ).toBe('Another module already has that number');
    expect(
      curriculumWriteFailure('Saving', {
        code: '23505',
        message: 'duplicate key value violates unique constraint "curriculum_modules_slug_key"',
      }).message,
    ).toBe('That slug is already in use');
  });
});
