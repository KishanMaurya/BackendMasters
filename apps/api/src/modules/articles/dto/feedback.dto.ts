import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import {
  FEEDBACK_REASONS,
  type ArticleFeedbackInput,
  type FeedbackReason,
} from '@backendmasters/shared';

export class ArticleFeedbackDto implements ArticleFeedbackInput {
  @ApiProperty()
  @IsBoolean()
  helpful: boolean;

  @ApiProperty({ enum: FEEDBACK_REASONS, required: false, description: 'Ignored for a yes' })
  @IsOptional()
  @IsIn(FEEDBACK_REASONS)
  reason?: FeedbackReason;
}
