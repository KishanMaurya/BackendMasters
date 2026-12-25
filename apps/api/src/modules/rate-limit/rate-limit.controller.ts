import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { RateLimitResult } from '@backendmasters/shared';
import { RateLimitCheckDto } from './dto/rate-limit.dto.js';
import { InternalSecretGuard } from './internal-secret.guard.js';
import { RateLimitService } from './rate-limit.service.js';

/** The website asks here before a reader searches, signs in or counts a view. */
@ApiExcludeController()
@Controller('internal/rate-limit')
@UseGuards(InternalSecretGuard)
export class RateLimitController {
  constructor(private readonly limits: RateLimitService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  check(@Body() { bucket, key }: RateLimitCheckDto): Promise<RateLimitResult> {
    return this.limits.check(bucket, key);
  }
}
