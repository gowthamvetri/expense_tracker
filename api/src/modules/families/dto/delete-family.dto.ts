import { Transform } from 'class-transformer';
import { IsString, MinLength } from 'class-validator';

export class DeleteFamilyDto {
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(1)
  confirmName!: string;
}
