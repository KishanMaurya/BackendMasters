import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  CurriculumModuleDetail,
  CurriculumModuleSummary,
  LessonContext,
} from '@backendmasters/shared';
import { ApiOkEnvelope } from '../../common/http/api-envelope.decorator.js';
import { SlugParam } from '../articles/dto/slug.param.js';
import { toLessonContext, toModuleDetail, toModuleSummary } from './curriculum.mapper.js';
import { CurriculumRepository } from './curriculum.repository.js';
import {
  CurriculumModuleDetailDto,
  CurriculumModuleSummaryDto,
  LessonContextDto,
} from './dto/curriculum.dto.js';

@ApiTags('curriculum')
@Controller('curriculum')
export class CurriculumController {
  constructor(private readonly curriculum: CurriculumRepository) {}

  @Get()
  @ApiOperation({ summary: 'Published modules in order, including ones with no lessons yet' })
  @ApiOkEnvelope(CurriculumModuleSummaryDto, { isArray: true })
  async list(): Promise<CurriculumModuleSummary[]> {
    return (await this.curriculum.findPublished()).map(toModuleSummary);
  }

  @Get('lessons/:slug')
  @ApiOperation({ summary: 'Where an article sits in the curriculum' })
  @ApiOkEnvelope(LessonContextDto)
  @ApiNotFoundResponse({ description: 'The article is not a published lesson' })
  async lesson(@Param() { slug }: SlugParam): Promise<LessonContext> {
    const context = toLessonContext(await this.curriculum.findPublished(), slug);
    if (!context) throw new NotFoundException('Not a lesson');
    return context;
  }

  @Get(':slug')
  @ApiOperation({ summary: 'One published module with its lessons and their topics' })
  @ApiOkEnvelope(CurriculumModuleDetailDto)
  @ApiNotFoundResponse({ description: 'No published module has this slug' })
  async get(@Param() { slug }: SlugParam): Promise<CurriculumModuleDetail> {
    const module = toModuleDetail(await this.curriculum.findPublished(), slug);
    if (!module) throw new NotFoundException('Module not found');
    return module;
  }
}
