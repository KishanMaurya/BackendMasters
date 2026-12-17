import { ApiProperty } from '@nestjs/swagger';
import {
  CATEGORY_SLUGS,
  type CategorySlug,
  type CurriculumLesson,
  type CurriculumLessonSummary,
  type CurriculumModuleDetail,
  type CurriculumModuleLink,
  type CurriculumModuleSummary,
  type Difficulty,
  type LessonContext,
} from '@backendmasters/shared';

export class CurriculumLessonSummaryDto implements CurriculumLessonSummary {
  @ApiProperty({ example: 'how-load-balancers-distribute-traffic' })
  slug: string;

  @ApiProperty()
  title: string;
}

export class CurriculumModuleLinkDto implements CurriculumModuleLink {
  @ApiProperty({ example: 'scaling-a-service' })
  slug: string;

  @ApiProperty({ example: 1 })
  number: number;

  @ApiProperty()
  title: string;
}

export class CurriculumModuleSummaryDto
  extends CurriculumModuleLinkDto
  implements CurriculumModuleSummary
{
  @ApiProperty()
  description: string;

  @ApiProperty({ enum: CATEGORY_SLUGS })
  categorySlug: CategorySlug;

  @ApiProperty({ type: [CurriculumLessonSummaryDto], description: 'Empty: coming soon' })
  lessons: CurriculumLessonSummaryDto[];

  @ApiProperty({ description: 'H2 sections across every lesson' })
  topicCount: number;

  @ApiProperty({ description: 'Total reading time' })
  minutes: number;
}

export class CurriculumLessonDto extends CurriculumLessonSummaryDto implements CurriculumLesson {
  @ApiProperty()
  description: string;

  @ApiProperty()
  readingTimeMinutes: number;

  @ApiProperty({ enum: ['easy', 'medium', 'hard'], nullable: true, type: String })
  difficulty: Difficulty | null;

  @ApiProperty({ type: [String], description: "The article's H2 headings" })
  topics: string[];
}

export class CurriculumModuleDetailDto
  extends CurriculumModuleLinkDto
  implements CurriculumModuleDetail
{
  @ApiProperty()
  description: string;

  @ApiProperty({ enum: CATEGORY_SLUGS })
  categorySlug: CategorySlug;

  @ApiProperty({ type: [CurriculumLessonDto] })
  lessons: CurriculumLessonDto[];

  @ApiProperty()
  topicCount: number;

  @ApiProperty()
  minutes: number;

  @ApiProperty({ type: CurriculumModuleLinkDto, nullable: true })
  previous: CurriculumModuleLinkDto | null;

  @ApiProperty({ type: CurriculumModuleLinkDto, nullable: true })
  next: CurriculumModuleLinkDto | null;
}

export class LessonContextDto implements LessonContext {
  @ApiProperty({ type: CurriculumModuleLinkDto })
  module: CurriculumModuleLinkDto;

  @ApiProperty({ description: '1-based' })
  number: number;

  @ApiProperty()
  total: number;

  @ApiProperty({ type: CurriculumLessonSummaryDto, nullable: true })
  previous: CurriculumLessonSummaryDto | null;

  @ApiProperty({ type: CurriculumLessonSummaryDto, nullable: true })
  next: CurriculumLessonSummaryDto | null;

  @ApiProperty({ type: CurriculumModuleLinkDto, nullable: true })
  nextModule: CurriculumModuleLinkDto | null;
}
