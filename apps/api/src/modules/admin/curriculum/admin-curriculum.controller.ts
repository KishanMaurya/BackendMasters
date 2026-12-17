import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type {
  AdminCurriculumModule,
  ContentChange,
  CurriculumArticleOption,
} from '@backendmasters/shared';
import { AdminGuard, type AdminContext } from '../../../common/auth/admin.guard.js';
import { CurrentAdmin } from '../../../common/auth/current-admin.decorator.js';
import { ArticleIdParam } from '../dto/article-input.dto.js';
import { AdminCurriculumService } from './admin-curriculum.service.js';
import { CurriculumModuleInputDto, CurriculumModuleUpdateDto } from './curriculum-input.dto.js';

@ApiTags('admin')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
@ApiForbiddenResponse({ description: 'Signed in, but not an administrator' })
@UseGuards(AdminGuard)
@Controller('admin/curriculum')
export class AdminCurriculumController {
  constructor(private readonly curriculum: AdminCurriculumService) {}

  @Get('modules')
  @ApiOperation({ summary: 'List every module in order, including drafts' })
  list(@CurrentAdmin() admin: AdminContext): Promise<AdminCurriculumModule[]> {
    return this.curriculum.list(admin);
  }

  @Get('articles')
  @ApiOperation({ summary: 'Every article, and the module each is already a lesson in' })
  articles(@CurrentAdmin() admin: AdminContext): Promise<CurriculumArticleOption[]> {
    return this.curriculum.articleOptions(admin);
  }

  @Get('modules/:id')
  @ApiOperation({ summary: 'Read any module' })
  get(
    @CurrentAdmin() admin: AdminContext,
    @Param() { id }: ArticleIdParam,
  ): Promise<AdminCurriculumModule> {
    return this.curriculum.get(admin, id);
  }

  @Post('modules')
  @ApiOperation({ summary: 'Create a draft module' })
  create(
    @CurrentAdmin() admin: AdminContext,
    @Body() input: CurriculumModuleInputDto,
  ): Promise<AdminCurriculumModule> {
    return this.curriculum.create(admin, input);
  }

  @Put('modules/:id')
  @ApiOperation({ summary: 'Save a module and the order of its lessons' })
  update(
    @CurrentAdmin() admin: AdminContext,
    @Param() { id }: ArticleIdParam,
    @Body() input: CurriculumModuleUpdateDto,
  ): Promise<ContentChange<AdminCurriculumModule>> {
    return this.curriculum.update(admin, id, input);
  }

  @Post('modules/:id/publish')
  @HttpCode(200)
  @ApiOperation({ summary: 'Publish a module. With no published lessons it shows as coming soon.' })
  publish(
    @CurrentAdmin() admin: AdminContext,
    @Param() { id }: ArticleIdParam,
  ): Promise<ContentChange<AdminCurriculumModule>> {
    return this.curriculum.publish(admin, id);
  }

  @Post('modules/:id/unpublish')
  @HttpCode(200)
  @ApiOperation({ summary: 'Return a module to draft' })
  unpublish(
    @CurrentAdmin() admin: AdminContext,
    @Param() { id }: ArticleIdParam,
  ): Promise<ContentChange<AdminCurriculumModule>> {
    return this.curriculum.unpublish(admin, id);
  }

  @Delete('modules/:id')
  @ApiOperation({ summary: 'Delete a module. Its articles are kept.' })
  delete(
    @CurrentAdmin() admin: AdminContext,
    @Param() { id }: ArticleIdParam,
  ): Promise<{ revalidated: boolean }> {
    return this.curriculum.delete(admin, id);
  }
}
