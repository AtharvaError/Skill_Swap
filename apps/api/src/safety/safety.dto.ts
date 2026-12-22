import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ReportReason } from '@prisma/client';

export class ReportProblemDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  message!: string;

  @IsString()
  @MaxLength(200)
  @IsOptional()
  page?: string;
}

export class ReportUserDto {
  @IsEnum(ReportReason)
  reason!: ReportReason;

  @Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  })
  @IsString()
  @MaxLength(1000)
  @IsOptional()
  details?: string;
}
