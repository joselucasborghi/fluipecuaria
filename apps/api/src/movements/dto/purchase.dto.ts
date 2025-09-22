import { IsDateString, IsInt, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class PurchaseMovementDto {
  @IsUUID()
  propertyId!: string;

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

  @IsNumber()
  @Min(0)
  totalPrice!: number;

  @IsOptional()
  @IsString()
  counterparty?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
