import { CanActivate, ExecutionContext, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { INTERNAL_SECRET_HEADER } from '@backendmasters/shared';
import type { Env } from '../../config/env.js';
import { hasInternalSecret } from './internal-secret.js';

/** Only the website may use internal routes. Anyone else sees a 404, as if they didn't exist. */
@Injectable()
export class InternalSecretGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const secret = this.config.get('REVALIDATE_SECRET', { infer: true });
    if (hasInternalSecret(request.headers[INTERNAL_SECRET_HEADER], secret)) return true;
    throw new NotFoundException();
  }
}
