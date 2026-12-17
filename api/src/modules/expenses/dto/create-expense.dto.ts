import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  ALL_TRANSACTION_CATEGORIES,
  TRANSACTION_TYPES,
  TransactionCategory,
  TransactionType,
} from '../../../common/constants/expense-categories';
import {
  PAYMENT_METHODS,
  PaymentMethod,
} from '../../../common/constants/payment-methods';

export class CreateExpenseDto {
  @IsOptional()
  @IsIn(TRANSACTION_TYPES)
  type: TransactionType = 'expense';

  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(1)
  @MaxLength(120)
  title!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000_000_000)
  amountMinor!: number;

  @IsIn(ALL_TRANSACTION_CATEGORIES)
  category!: TransactionCategory;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'expenseDate must be YYYY-MM-DD',
  })
  expenseDate!: string;

  @IsOptional()
  @IsIn(PAYMENT_METHODS)
  paymentMethod?: PaymentMethod;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(500)
  notes?: string;
}
