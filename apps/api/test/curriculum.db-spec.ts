/**
 * The curriculum API against local Supabase with the seed loaded, signed in as the seeded local
 * accounts. Requires `npm run db:start`, `npm run db:reset` and an apps/api/.env.
 */
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createClient } from '@supabase/supabase-js';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type {
  AdminCurriculumModule,
  CurriculumArticleOption,
  CurriculumModuleDetail,
  CurriculumModuleSummary,
  LessonContext,
} from '@backendmasters/shared';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { RevalidationService } from '../src/modules/admin/revalidation.service.js';

async function signIn(email: string, password: string): Promise<string> {
  const client = createClient(
    process.env.SUPABASE_URL ?? '',
    process.env.SUPABASE_PUBLISHABLE_KEY ?? '',
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new Error(`Sign-in failed for ${email}`);
  return data.session.access_token;
}

describe('Curriculum API (local Supabase)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let readerToken: string;
  const revalidation = { revalidateContent: vi.fn(() => Promise.resolve(true)) };

  const server = () => request(app.getHttpServer());
  const asAdmin = (method: 'get' | 'post' | 'put' | 'delete', path: string) =>
    server()[method](`/api/v1${path}`).set('Authorization', `Bearer ${adminToken}`);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(RevalidationService)
      .useValue(revalidation)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();

    adminToken = await signIn('admin@backendmasters.test', 'local-admin-password');
    readerToken = await signIn('reader@backendmasters.test', 'local-reader-password');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('public', () => {
    it('lists published modules in order, with coming-soon ones empty', async () => {
      const { body } = await server().get('/api/v1/curriculum').expect(200);
      const modules = body.data as CurriculumModuleSummary[];
      expect(modules.map((module) => module.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(modules[0]).toMatchObject({
        slug: 'scaling-a-service',
        categorySlug: 'hld',
        lessons: [
          { slug: 'how-load-balancers-distribute-traffic' },
          { slug: 'cache-stampede-explained' },
        ],
      });
      expect(modules[6]?.lessons).toEqual([]);
    });

    it('leaves draft articles out of a module', async () => {
      const { body } = await server().get('/api/v1/curriculum/observability').expect(200);
      const module = body.data as CurriculumModuleDetail;
      expect(module.lessons.map((lesson) => lesson.slug)).toEqual(['sli-slo-sla-explained']);
    });

    it('gives a module its lessons, their topics and its neighbours', async () => {
      const { body } = await server().get('/api/v1/curriculum/scaling-a-service').expect(200);
      const module = body.data as CurriculumModuleDetail;
      expect(module.lessons[0]?.topics).toContain('Choosing an algorithm');
      expect(module.topicCount).toBe(
        module.lessons.reduce((sum, lesson) => sum + lesson.topics.length, 0),
      );
      expect(module.previous).toBeNull();
      expect(module.next?.slug).toBe('rate-limiting-and-retries');
    });

    it('places an article in its module, and points the last lesson at the next module', async () => {
      const { body } = await server()
        .get('/api/v1/curriculum/lessons/cache-stampede-explained')
        .expect(200);
      expect(body.data as LessonContext).toMatchObject({
        module: { slug: 'scaling-a-service', number: 1 },
        number: 2,
        total: 2,
        previous: { slug: 'how-load-balancers-distribute-traffic' },
        next: null,
        nextModule: { slug: 'rate-limiting-and-retries' },
      });
    });

    it('answers 404 for an unknown module, a non-lesson and a draft lesson', async () => {
      await server().get('/api/v1/curriculum/no-such-module').expect(404);
      await server().get('/api/v1/curriculum/lessons/no-such-article').expect(404);
      await server().get('/api/v1/curriculum/lessons/draft-sre-golden-signals').expect(404);
    });
  });

  describe('admin', () => {
    it('refuses readers and visitors', async () => {
      await server().get('/api/v1/admin/curriculum/modules').expect(401);
      await server()
        .get('/api/v1/admin/curriculum/modules')
        .set('Authorization', `Bearer ${readerToken}`)
        .expect(403);
    });

    it('shows draft lessons to the administrator, with their state', async () => {
      const { body } = await asAdmin('get', '/admin/curriculum/modules').expect(200);
      const observability = (body.data as AdminCurriculumModule[]).find(
        (module) => module.slug === 'observability',
      );
      expect(observability?.lessons.map((lesson) => lesson.state)).toEqual(['published', 'draft']);
    });

    it('lists articles with the module each is in', async () => {
      const { body } = await asAdmin('get', '/admin/curriculum/articles').expect(200);
      const options = body.data as CurriculumArticleOption[];
      expect(options.find((option) => option.slug === 'sliding-window-pattern')?.moduleNumber).toBe(
        6,
      );
    });

    it('creates, orders, publishes and deletes a module', async () => {
      const categoryId = (
        (await asAdmin('get', '/admin/categories').expect(200)).body.data as {
          id: string;
        }[]
      )[0]?.id;
      const articleIds: string[] = [];
      for (const slug of ['spec-lesson-one', 'spec-lesson-two']) {
        const article = await asAdmin('post', '/admin/articles')
          .send({
            slug,
            title: slug,
            description: 'A lesson',
            content: '## First topic\n\nText',
            coverImageUrl: null,
            categoryId,
            difficulty: null,
            seoTitle: null,
            seoDescription: null,
            isFeatured: false,
            tagIds: [],
          })
          .expect(201);
        articleIds.push(article.body.data.id as string);
      }
      const options = (await asAdmin('get', '/admin/curriculum/articles').expect(200)).body
        .data as CurriculumArticleOption[];
      expect(
        options.filter((option) => articleIds.includes(option.id)).map((o) => o.moduleNumber),
      ).toEqual([null, null]);

      const created = await asAdmin('post', '/admin/curriculum/modules')
        .send({
          number: 42,
          slug: 'spec-module',
          title: 'Spec module',
          description: 'Made by a test',
          categorySlug: 'hld',
          articleIds: [],
        })
        .expect(201);
      const module = created.body.data as AdminCurriculumModule;
      expect(module.status).toBe('draft');

      const lessons = [...articleIds].reverse();
      const saved = await asAdmin('put', `/admin/curriculum/modules/${module.id}`)
        .send({
          number: 42,
          slug: 'spec-module',
          title: 'Spec module',
          description: 'Made by a test',
          categorySlug: 'hld',
          articleIds: lessons,
          expectedUpdatedAt: module.updatedAt,
        })
        .expect(200);
      const updated = saved.body.data.result as AdminCurriculumModule;
      expect(updated.lessons.map((lesson) => lesson.articleId)).toEqual(lessons);

      // An old tab can't overwrite the newer save.
      await asAdmin('put', `/admin/curriculum/modules/${module.id}`)
        .send({
          number: 42,
          slug: 'spec-module',
          title: 'Stale',
          description: '',
          categorySlug: 'hld',
          articleIds: [],
          expectedUpdatedAt: module.updatedAt,
        })
        .expect(409);

      revalidation.revalidateContent.mockClear();
      await asAdmin('post', `/admin/curriculum/modules/${module.id}/publish`).expect(200);
      expect(revalidation.revalidateContent).toHaveBeenCalled();
      const listed = (await server().get('/api/v1/curriculum').expect(200)).body
        .data as CurriculumModuleSummary[];
      expect(listed.some((candidate) => candidate.slug === 'spec-module')).toBe(true);

      await asAdmin('delete', `/admin/curriculum/modules/${module.id}`).expect(200);
      await asAdmin('get', `/admin/curriculum/modules/${module.id}`).expect(404);

      // Deleting a module keeps its articles.
      for (const id of articleIds) {
        await asAdmin('get', `/admin/articles/${id}`).expect(200);
        await asAdmin('delete', `/admin/articles/${id}`).expect(200);
      }
    });

    it('explains a taken number and an article already in another module', async () => {
      const base = {
        slug: 'spec-conflict',
        title: 'Conflict',
        description: '',
        categorySlug: 'hld',
        articleIds: [],
      };
      const taken = await asAdmin('post', '/admin/curriculum/modules')
        .send({ ...base, number: 1 })
        .expect(409);
      expect(taken.body.error.message).toBe('Another module already has that number');

      const options = (await asAdmin('get', '/admin/curriculum/articles').expect(200)).body
        .data as CurriculumArticleOption[];
      const inModuleSix = options.find((option) => option.moduleNumber === 6);
      const refused = await asAdmin('post', '/admin/curriculum/modules')
        .send({ ...base, number: 43, articleIds: [inModuleSix?.id] })
        .expect(422);
      expect(refused.body.error.message).toMatch(/is already a lesson in module 6$/);

      // The refused save left nothing behind.
      const modules = (await asAdmin('get', '/admin/curriculum/modules').expect(200)).body
        .data as AdminCurriculumModule[];
      expect(modules.some((module) => module.slug === 'spec-conflict')).toBe(false);
    });

    it('validates the input', async () => {
      const { body } = await asAdmin('post', '/admin/curriculum/modules')
        .send({ number: 0, slug: 'Bad Slug', title: '', categorySlug: 'nope', articleIds: ['x'] })
        .expect(400);
      expect(body.error.code).toBe('BAD_REQUEST');
    });
  });
});
