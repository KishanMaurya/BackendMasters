import { INestApplication, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Express } from 'express';
import helmet from 'helmet';
import { BRAND } from '@backendmasters/shared';
import type { Env } from './config/env.js';
import { APP_VERSION } from './version.js';

/** HTTP setup shared by the real server and integration tests, so tests exercise the same app. */
export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  const isProduction = config.get('NODE_ENV', { infer: true }) === 'production';
  // Rate limits key on the caller's address, so it must be the client's, not the load balancer's.
  const proxyHops = config.get('TRUST_PROXY_HOPS', { infer: true }) ?? (isProduction ? 1 : 0);
  (app.getHttpAdapter().getInstance() as Express).set('trust proxy', proxyHops);

  app.use(helmet());
  app.enableCors({
    origin: config
      .get('CORS_ORIGINS', { infer: true })
      .split(',')
      .map((origin) => origin.trim()),
    credentials: true,
  });
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.enableShutdownHooks();

  const swaggerEnabled = config.get('SWAGGER_ENABLED', { infer: true }) ?? !isProduction;
  if (swaggerEnabled) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle(`${BRAND.name} API`)
        .setDescription(BRAND.tagline)
        .setVersion(APP_VERSION)
        .addBearerAuth()
        .build(),
    );
    SwaggerModule.setup('api/docs', app, document);
  }
}
