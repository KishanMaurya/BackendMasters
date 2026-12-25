import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { ArticleDetail, ArticleSummary } from '@backendmasters/shared';
import { ApiOkEnvelope } from '../../common/http/api-envelope.decorator.js';
import type { Paginated } from '../../common/http/paginated.js';
import { ArticlesService } from './articles.service.js';
import { ArticleDetailDto, ArticleSummaryDto } from './dto/article.dto.js';
import { ArticleFeedbackDto } from './dto/feedback.dto.js';
import { ListArticlesQuery } from './dto/list-articles.query.js';
import { SlugParam } from './dto/slug.param.js';

@ApiTags('articles')
@Controller('articles')
export class ArticlesController {
  constructor(private readonly articles: ArticlesService) {}

  @Get()
  @ApiOperation({ summary: 'List published articles, newest first' })
  @ApiOkEnvelope(ArticleSummaryDto, { isArray: true, paginated: true })
  list(@Query() query: ListArticlesQuery): Promise<Paginated<ArticleSummary>> {
    return this.articles.list(query);
  }

  // Declared before :slug, so "slugs" is a reserved word for article slugs.
  @Get('slugs')
  @ApiOperation({ summary: 'List every published slug, for prerendering' })
  @ApiOkResponse({ description: '`data` is an array of slugs', schema: { type: 'object' } })
  listSlugs(): Promise<string[]> {
    return this.articles.listSlugs();
  }

  // Declared before :slug too, so "popular" is reserved as well.
  @Get('popular')
  @ApiOperation({
    summary: 'The most read published articles of the last 90 days',
    description: 'In order, most read first. The number of views isn’t included.',
  })
  @ApiOkEnvelope(ArticleSummaryDto, { isArray: true })
  popular(): Promise<ArticleSummary[]> {
    return this.articles.getPopular();
  }

  @Get(':slug/related')
  @ApiOperation({ summary: 'Up to three related published articles' })
  @ApiOkEnvelope(ArticleSummaryDto, { isArray: true })
  @ApiNotFoundResponse({ description: 'No published article has this slug' })
  related(@Param() { slug }: SlugParam): Promise<ArticleSummary[]> {
    return this.articles.getRelated(slug);
  }

  @Post(':slug/views')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Count one view of a published article',
    description: 'Called by the website. Stores the time only, nothing about the reader.',
  })
  @ApiNoContentResponse({ description: 'The view was counted' })
  @ApiNotFoundResponse({ description: 'No published article has this slug' })
  recordView(@Param() { slug }: SlugParam): Promise<void> {
    return this.articles.recordView(slug);
  }

  @Post(':slug/feedback')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Record whether a published article helped',
    description: 'Called by the website. Stores the answer only, nothing about the reader.',
  })
  @ApiNoContentResponse({ description: 'The answer was recorded' })
  @ApiNotFoundResponse({ description: 'No published article has this slug' })
  recordFeedback(
    @Param() { slug }: SlugParam,
    @Body() feedback: ArticleFeedbackDto,
  ): Promise<void> {
    return this.articles.recordFeedback(slug, feedback);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Read one published article' })
  @ApiOkEnvelope(ArticleDetailDto)
  @ApiNotFoundResponse({ description: 'No published article has this slug' })
  get(@Param() { slug }: SlugParam): Promise<ArticleDetail> {
    return this.articles.getBySlug(slug);
  }
}
