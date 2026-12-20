import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type FamilyDocument = HydratedDocument<Family>;

@Schema({ timestamps: true, collection: 'families' })
export class Family {
  @Prop({ required: true, trim: true, minlength: 2, maxlength: 60 })
  name!: string;

  @Prop({ required: true, enum: ['INR'], default: 'INR' })
  currency!: 'INR';

  @Prop({ required: true, default: 'Asia/Kolkata' })
  timezone!: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy!: Types.ObjectId;

  @Prop({ trim: true })
  googleScriptUrl?: string;

  @Prop({ trim: true })
  googleSheetsSecret?: string;

  createdAt!: Date;
  updatedAt!: Date;
}

export const FamilySchema = SchemaFactory.createForClass(Family);
