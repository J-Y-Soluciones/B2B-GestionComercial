import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  IsEnum,
  MinLength,
} from 'class-validator';
import { CustomerType } from '@prisma/client';

export class CreateProspectDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  @MaxLength(100)
  firstName!: string;

  @IsString()
  @IsNotEmpty({ message: 'El apellido es obligatorio.' })
  @MaxLength(100)
  lastName!: string;

  @IsString()
  @IsNotEmpty({ message: 'El teléfono es obligatorio.' })
  @MaxLength(20)
  phone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  workshopName?: string;

  @IsString()
  @IsNotEmpty({
    message: 'La ubicación o referencia del taller es obligatoria.',
  })
  location!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateProspectDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  workshopName?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ConvertProspectDto {
  @IsEnum(CustomerType, {
    message: 'El tipo de cliente debe ser NATURAL o BUSINESS.',
  })
  type!: CustomerType;

  @IsString()
  @IsNotEmpty({ message: 'El DNI o RUC es obligatorio para formalizar.' })
  @MinLength(8)
  @MaxLength(11)
  documentNumber!: string;

  @IsString()
  @IsNotEmpty({ message: 'La razón social o nombre fiscal es obligatoria.' })
  name!: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  address?: string;
}
