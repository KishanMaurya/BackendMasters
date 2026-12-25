/**
 * Proves rate limits hold across separate copies of the API, as on AWS Lambda.
 * Requires `npm run db:start`, `npm run db:reset` and an apps/api/.env. Run with `npm run test:db`.
 */
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { INTERNAL_SECRET_HEADER } from '@backendmasters/shared';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { BUCKET_RULES } from '../src/modules/rate-limit/rate-limit.policy.js';

async function start(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>({ logger: false });
  configureApp(app);
  await app.init();
  return app;
}

describe('Rate limits shared between copies of the API (local Supabase)', () => {
  let first: INestApplication<App>;
  let second: INestApplication<App>;
  const secret = process.env.REVALIDATE_SECRET;

  beforeAll(async () => {
    [first, second] = await Promise.all([start(), start()]);
  });

  afterAll(async () => {
    await Promise.all([first.close(), second.close()]);
  });

  it.skipIf(!secret)('counts hits from both copies together', async () => {
    const key = `shared-${randomUUID()}`;
    const check = (app: INestApplication<App>) =>
      request(app.getHttpServer())
        .post('/api/v1/internal/rate-limit')
        .set(INTERNAL_SECRET_HEADER, secret as string)
        .send({ bucket: 'sign-in-account', key })
        .expect(200);

    const { limit } = BUCKET_RULES['sign-in-account'];
    for (let i = 0; i < limit; i += 1) {
      const { body } = await check(i % 2 === 0 ? first : second);
      expect(body.data.allowed).toBe(true);
    }
    // Neither copy has seen the limit on its own, but together they have.
    const { body } = await check(second);
    expect(body.data.allowed).toBe(false);
    expect(body.data.retryAfterSeconds).toBeGreaterThan(0);
  });
});
