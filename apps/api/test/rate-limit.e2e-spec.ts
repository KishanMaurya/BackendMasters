// Before imports: ConfigModule reads the environment when AppModule loads.
vi.hoisted(() => {
  for (const key of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY']) {
    process.env[key] = '';
  }
  process.env.REVALIDATE_SECRET = 'rate-limit-spec-secret-0123456789abcdef';
});

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { INTERNAL_SECRET_HEADER } from '@backendmasters/shared';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { BUCKET_RULES, DIRECT_RULE } from '../src/modules/rate-limit/rate-limit.policy.js';

const SECRET = 'rate-limit-spec-secret-0123456789abcdef';

describe('Rate limits (integration)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const server = () => request(app.getHttpServer());
  const check = (body: object, secret: string | null = SECRET) => {
    const call = server().post('/api/v1/internal/rate-limit').send(body);
    return secret === null ? call : call.set(INTERNAL_SECRET_HEADER, secret);
  };

  describe('the check the website asks for', () => {
    it("is hidden from anyone without the website's secret", async () => {
      await check({ bucket: 'search', key: 'a' }, null).expect(404);
      await check({ bucket: 'search', key: 'a' }, 'wrong').expect(404);
    });

    it('allows a reader up to the limit, then says how long to wait', async () => {
      const { limit } = BUCKET_RULES['sign-in-account'];
      for (let i = 0; i < limit; i += 1) {
        const { body } = await check({ bucket: 'sign-in-account', key: 'someone' }).expect(200);
        expect(body.data).toEqual({ allowed: true, retryAfterSeconds: 0 });
      }
      const { body } = await check({ bucket: 'sign-in-account', key: 'someone' }).expect(200);
      expect(body.data.allowed).toBe(false);
      expect(body.data.retryAfterSeconds).toBeGreaterThan(0);

      // Other readers and other buckets are unaffected.
      const other = await check({ bucket: 'sign-in-account', key: 'someone-else' }).expect(200);
      expect(other.body.data.allowed).toBe(true);
      const search = await check({ bucket: 'search', key: 'someone' }).expect(200);
      expect(search.body.data.allowed).toBe(true);
    });

    it('rejects unknown buckets and oversized keys', async () => {
      await check({ bucket: 'everything', key: 'a' }).expect(400);
      await check({ bucket: 'search', key: 'x'.repeat(129) }).expect(400);
      await check({ bucket: 'search' }).expect(400);
    });
  });

  describe('direct callers', () => {
    it('are limited per address, with Retry-After, while the website is not', async () => {
      for (let i = 0; i < DIRECT_RULE.limit; i += 1) {
        await server().get('/api/v1/articles/Not_A_Slug').expect(400);
      }
      const limited = await server().get('/api/v1/articles/Not_A_Slug').expect(429);
      expect(limited.body.error.code).toBe('TOO_MANY_REQUESTS');
      expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);

      await server()
        .get('/api/v1/articles/Not_A_Slug')
        .set(INTERNAL_SECRET_HEADER, SECRET)
        .expect(400);
      // The host's health check always gets through.
      await server().get('/api/v1/health').expect(200);
    });
  });
});
