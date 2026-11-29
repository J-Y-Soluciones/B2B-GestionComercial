import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class QuantityTierItemDto {
  @IsInt()
  @Min(2)
  minQuantity!: number;

  @IsOptional()
  @IsInt()
  @Min(2)
  maxQuantity?: number | null;

  @IsNumber()
  @Min(0.01)
  tierPrice!: number;

  @IsBoolean()
  isActive!: boolean;
}

export class UpsertProductQuantityTiersDto {
  @IsUUID()
  productId!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuantityTierItemDto)
  tiers!: QuantityTierItemDto[];
}

export class TogglePromotionSwitchDto {
  @IsBoolean()
  isActive!: boolean;
}
