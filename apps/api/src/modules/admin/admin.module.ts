import { Module } from '@nestjs/common';
import { AdminGuard } from '../../common/auth/admin.guard.js';
import { AdminArticlesRepository } from './admin-articles.repository.js';
import { AdminArticlesService } from './admin-articles.service.js';
import { AdminController } from './admin.controller.js';
import { AdminCurriculumController } from './curriculum/admin-curriculum.controller.js';
import { AdminCurriculumRepository } from './curriculum/admin-curriculum.repository.js';
import { AdminCurriculumService } from './curriculum/admin-curriculum.service.js';
import { DashboardRepository } from './dashboard.repository.js';
import { FeedbackRepository } from './feedback.repository.js';
import { LearningController } from './learning/learning.controller.js';
import { LearningRepository } from './learning/learning.repository.js';
import { LearningService } from './learning/learning.service.js';
import { MediaService } from './media.service.js';
import { RevalidationService } from './revalidation.service.js';
import { ScheduledContentService } from './scheduled-content.service.js';
import { ScheduledTasksController } from './scheduled-tasks.controller.js';
import { TaxonomyRepository } from './taxonomy.repository.js';
import { TaxonomyService } from './taxonomy.service.js';

@Module({
  controllers: [
    AdminController,
    AdminCurriculumController,
    LearningController,
    ScheduledTasksController,
  ],
  providers: [
    AdminGuard,
    AdminArticlesRepository,
    AdminArticlesService,
    AdminCurriculumRepository,
    AdminCurriculumService,
    DashboardRepository,
    FeedbackRepository,
    LearningRepository,
    LearningService,
    MediaService,
    RevalidationService,
    ScheduledContentService,
    TaxonomyRepository,
    TaxonomyService,
  ],
})
export class AdminModule {}
