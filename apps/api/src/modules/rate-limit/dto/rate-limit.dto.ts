import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Length } from 'class-validator';
import {
  RATE_LIMIT_BUCKETS,
  type RateLimitBucket,
  type RateLimitCheck,
  type RateLimitResult,
} from '@backendmasters/shared';

export class RateLimitCheckDto implements RateLimitCheck {
  @ApiProperty({ enum: RATE_LIMIT_BUCKETS })
  @IsIn(RATE_LIMIT_BUCKETS)
  bucket: RateLimitBucket;

  @ApiProperty({ description: 'A client address, or a hash of an email', example: '203.0.113.7' })
  @IsString()
  @Length(1, 128)
  key: string;
}

export class RateLimitResultDto implements RateLimitResult {
  @ApiProperty()
  allowed: boolean;

  @ApiProperty({ example: 0 })
  retryAfterSeconds: number;
}
