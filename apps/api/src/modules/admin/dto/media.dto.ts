import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Matches } from 'class-validator';
import { IMAGE_CONTENT_TYPES, type ImageContentType } from '@backendmasters/shared';
import { UPLOAD_PATH } from '../media.service.js';

export class ImageUploadRequestDto {
  @ApiProperty({ enum: IMAGE_CONTENT_TYPES })
  @IsIn(IMAGE_CONTENT_TYPES)
  contentType: ImageContentType;
}

export class ImageUploadCompleteDto {
  @ApiProperty({ example: '2026/0b7c3f5e-6a51-4f7e-9a39-3c2f1d4e5a6b.png' })
  @IsString()
  @Matches(UPLOAD_PATH, { message: 'Unknown upload' })
  path: string;
}
