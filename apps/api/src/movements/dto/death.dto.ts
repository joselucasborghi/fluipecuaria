import { IsDateString, IsInt, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class DeathMovementDto {
  @IsUUID()
  lotId!: string;

  @IsDateString()
  date!: string;

  @IsInt()
  @Min(1)
  headcount!: number;

  @IsNumber()
  @Min(0)
  avgWeightKg!: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
