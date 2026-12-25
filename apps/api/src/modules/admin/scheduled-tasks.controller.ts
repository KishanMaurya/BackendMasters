import { Controller, HttpCode, HttpStatus, NotFoundException, Post, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request } from 'express';
import { isLambdaEvent } from '../../common/http/lambda.js';
import { ScheduledContentService } from './scheduled-content.service.js';

/**
 * On AWS Lambda, an EventBridge schedule invokes the function once a minute and the Lambda Web
 * Adapter posts the event here (set AWS_LWA_PASS_THROUGH_PATH to this path). Requests that
 * came over HTTP get a 404, so the public can't run it. Elsewhere a timer does the same work.
 */
@ApiExcludeController()
@Controller('internal/scheduled-tasks')
export class ScheduledTasksController {
  constructor(private readonly scheduled: ScheduledContentService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async run(@Req() request: Request): Promise<void> {
    if (!isLambdaEvent(request)) throw new NotFoundException();
    await this.scheduled.runFromScheduler();
  }
}
