import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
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

export type ExpenseDocument = HydratedDocument<Expense>;

@Schema({ timestamps: true, collection: 'expenses' })
export class Expense {
  @Prop({ type: Types.ObjectId, ref: 'Family', required: true })
  familyId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy!: Types.ObjectId;

  @Prop({ required: true, enum: TRANSACTION_TYPES, default: 'expense' })
  type!: TransactionType;

  @Prop({ required: true, trim: true, minlength: 1, maxlength: 120 })
  title!: string;

  @Prop({
    required: true,
    min: 1,
    max: 1_000_000_000,
    validate: {
      validator: Number.isInteger,
      message: 'amountMinor must be an integer',
    },
  })
  amountMinor!: number;

  @Prop({ required: true, enum: ['INR'], default: 'INR' })
  currency!: 'INR';

  @Prop({ required: true, enum: ALL_TRANSACTION_CATEGORIES })
  category!: TransactionCategory;

  @Prop({ required: true })
  expenseDate!: Date;

  @Prop({ required: false, enum: PAYMENT_METHODS })
  paymentMethod?: PaymentMethod;

  @Prop({ required: false, trim: true, maxlength: 500 })
  notes?: string;

  createdAt!: Date;
  updatedAt!: Date;
}

export const ExpenseSchema = SchemaFactory.createForClass(Expense);
ExpenseSchema.index({ familyId: 1, expenseDate: -1, _id: -1 });
ExpenseSchema.index({ familyId: 1, type: 1, expenseDate: -1 });
ExpenseSchema.index({ familyId: 1, createdBy: 1, expenseDate: -1 });
ExpenseSchema.index({ familyId: 1, category: 1, expenseDate: -1 });
ExpenseSchema.index({ familyId: 1, amountMinor: -1 });
