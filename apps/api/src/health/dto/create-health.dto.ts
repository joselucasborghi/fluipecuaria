import { HealthType } from '@prisma/client';
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateHealthDto {
  @IsDateString()
  date!: string;

  @IsEnum(HealthType)
  type!: HealthType;

  @IsString()
  product!: string;

  @IsOptional()
  @IsString()
  dose?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  costTotal?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
