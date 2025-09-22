import { IsDateString, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class TransferMovementDto {
  @IsString()
  fromLotId!: string;

  @IsString()
  toLotId!: string;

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
