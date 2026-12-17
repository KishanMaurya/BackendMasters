import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsISO8601,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  CATEGORY_SLUGS,
  CURRICULUM_LIMITS,
  type CategorySlug,
  type CurriculumModuleInput,
} from '@backendmasters/shared';
import { SLUG_PATTERN } from '../../articles/dto/list-articles.query.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CurriculumModuleInputDto implements CurriculumModuleInput {
  @ApiProperty({ minimum: 1, maximum: 99, description: 'Shown as "Module 01"; one per number' })
  @Type(() => Number)
  @IsInt()
  @Min(CURRICULUM_LIMITS.number.min)
  @Max(CURRICULUM_LIMITS.number.max)
  number: number;

  @ApiProperty({ example: 'scaling-a-service' })
  @Matches(SLUG_PATTERN, { message: 'slug must use lowercase letters, numbers and hyphens' })
  @MaxLength(120)
  slug: string;

  @ApiProperty({ example: 'Scaling a Service' })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(CURRICULUM_LIMITS.title)
  title: string;

  @ApiProperty()
  @Transform(trim)
  @IsString()
  @MaxLength(CURRICULUM_LIMITS.description)
  description: string;

  @ApiProperty({ enum: CATEGORY_SLUGS, description: 'The track it belongs to' })
  @IsIn(CATEGORY_SLUGS)
  categorySlug: CategorySlug;

  @ApiProperty({ type: [String], format: 'uuid', description: 'Article ids in lesson order' })
  @IsArray()
  @ArrayMaxSize(CURRICULUM_LIMITS.lessons)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  articleIds: string[];
}

export class CurriculumModuleUpdateDto extends CurriculumModuleInputDto {
  @ApiProperty({ description: 'The updatedAt value the editor loaded' })
  @IsISO8601()
  expectedUpdatedAt: string;
}
