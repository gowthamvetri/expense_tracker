import { Transform } from 'class-transformer';
import {
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateFamilyDto {
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(2)
  @MaxLength(60)
  name!: string;

  @IsOptional()
  @IsIn(['INR'])
  currency?: 'INR';

  @IsOptional()
  @IsUrl({ require_tld: false })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  googleScriptUrl?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(256)
  googleSheetsSecret?: string;
}
