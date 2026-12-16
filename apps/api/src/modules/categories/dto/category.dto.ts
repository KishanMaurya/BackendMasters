import { ApiProperty } from '@nestjs/swagger';
import { CATEGORY_SLUGS, type CategorySlug, type CategorySummary } from '@backendmasters/shared';

export class CategoryDto implements CategorySummary {
  @ApiProperty({ enum: CATEGORY_SLUGS })
  slug: CategorySlug;

  @ApiProperty({ example: 'High-Level Design' })
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ description: 'Published articles in this category', example: 4 })
  articleCount: number;

  @ApiProperty({ description: 'Published DSA problems. 0 outside the DSA track', example: 12 })
  problemCount: number;

  @ApiProperty({
    description: 'Published interview questions. 0 outside the interview track',
    example: 9,
  })
  questionCount: number;
}
