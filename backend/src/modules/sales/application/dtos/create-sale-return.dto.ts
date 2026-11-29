import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
  ArrayMinSize,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ReturnCondition } from '@prisma/client';

export class SaleReturnItemDto {
  @IsUUID()
  productId!: string;

  @IsUUID()
  supplierId!: string;

  @IsInt()
  @Min(1, { message: 'La cantidad a devolver debe ser al menos 1.' })
  quantity!: number;
}

export class CreateSaleReturnDto {
  @IsEnum(ReturnCondition, {
    message:
      'La condición debe ser GOOD_CONDITION (devolución) o DEFECTIVE (garantía).',
  })
  condition!: ReturnCondition;

  @IsString()
  @IsNotEmpty({
    message: 'Debe ingresar el motivo de la devolución o garantía.',
  })
  reason!: string;

  @IsOptional()
  @IsBoolean()
  generateVoucher?: boolean;

  @IsArray()
  @ArrayMinSize(1, {
    message: 'Debe seleccionar al menos un producto para devolver.',
  })
  @ValidateNested({ each: true })
  @Type(() => SaleReturnItemDto)
  items!: SaleReturnItemDto[];
}
