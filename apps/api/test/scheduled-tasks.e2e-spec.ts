// Before imports: ConfigModule reads the environment when AppModule loads.
vi.hoisted(() => {
  for (const key of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY']) {
    process.env[key] = '';
  }
});

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

const PATH = '/api/v1/internal/scheduled-tasks';
const CONTEXT = 'x-amzn-request-context';

describe('Scheduled tasks on Lambda (integration)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const post = () => request(app.getHttpServer()).post(PATH);

  it('does not exist off Lambda, even with a forged context', async () => {
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', '');
    await post().set(CONTEXT, 'null').expect(404);
  });

  it('runs for a scheduled event on Lambda', async () => {
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', 'backendmasters-api');
    await post().set(CONTEXT, 'null').expect(204);
  });

  it('refuses anything that came over HTTP on Lambda', async () => {
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', 'backendmasters-api');
    const overHttp = JSON.stringify({ http: { method: 'POST', sourceIp: '203.0.113.9' } });
    await post().set(CONTEXT, overHttp).expect(404);
    await post().expect(404);
  });
});
