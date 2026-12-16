import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DirectRateLimitGuard } from './direct-rate-limit.guard.js';
import { InternalSecretGuard } from './internal-secret.guard.js';
import { RateLimitController } from './rate-limit.controller.js';
import { RateLimitService } from './rate-limit.service.js';

@Global()
@Module({
  controllers: [RateLimitController],
  providers: [
    RateLimitService,
    InternalSecretGuard,
    { provide: APP_GUARD, useClass: DirectRateLimitGuard },
  ],
  exports: [RateLimitService],
})
export class RateLimitModule {}
