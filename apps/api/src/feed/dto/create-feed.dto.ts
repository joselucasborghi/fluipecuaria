import { IsDateString, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateFeedDto {
  @IsDateString()
  date!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  qtyPerHeadKg?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  costTotal?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
