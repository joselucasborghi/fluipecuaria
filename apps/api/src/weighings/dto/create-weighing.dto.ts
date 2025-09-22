import { IsDateString, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateWeighingDto {
  @IsDateString()
  date!: string;

  @IsInt()
  @Min(0)
  headcount!: number;

  @IsNumber()
  @Min(0)
  avgWeightKg!: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
