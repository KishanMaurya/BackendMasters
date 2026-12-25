import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { INTERNAL_SECRET_HEADER } from '@backendmasters/shared';
import { callerAddress } from '../../common/http/lambda.js';
import type { Env } from '../../config/env.js';
import { hasInternalSecret } from './internal-secret.js';
import { RateLimitService } from './rate-limit.service.js';

/** The host's health check calls this often, and it reads nothing a caller could abuse. */
const UNLIMITED_PATHS = new Set(['/api/v1/health']);

/**
 * A general limit per address for anyone calling the API directly. The website is exempt: it
 * proves itself with the shared secret and limits each reader itself, since every reader reaches
 * the API from the website's own servers.
 */
@Injectable()
export class DirectRateLimitGuard implements CanActivate {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly limits: RateLimitService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    if (UNLIMITED_PATHS.has(request.path)) return true;

    const secret = this.config.get('REVALIDATE_SECRET', { infer: true });
    if (hasInternalSecret(request.headers[INTERNAL_SECRET_HEADER], secret)) return true;

    const { allowed, retryAfterSeconds } = await this.limits.checkDirect(callerAddress(request));
    if (allowed) return true;

    http.getResponse<Response>().setHeader('Retry-After', String(retryAfterSeconds));
    throw new HttpException('Too many requests. Please slow down.', HttpStatus.TOO_MANY_REQUESTS);
  }
}
