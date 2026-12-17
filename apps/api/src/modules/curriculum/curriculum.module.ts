import { Module } from '@nestjs/common';
import { CurriculumController } from './curriculum.controller.js';
import { CurriculumRepository } from './curriculum.repository.js';

@Module({
  controllers: [CurriculumController],
  providers: [CurriculumRepository],
})
export class CurriculumModule {}
