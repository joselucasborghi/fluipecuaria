import { LotCategory } from '@prisma/client';
import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateLotDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEnum(LotCategory)
  category!: LotCategory;

  @IsInt()
  @Min(0)
  headcount!: number;

  @IsNumber()
  @Min(0)
  avgWeightKg!: number;

  @IsDateString()
  startDate!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
