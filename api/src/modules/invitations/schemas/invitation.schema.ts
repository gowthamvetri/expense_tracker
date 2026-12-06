import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type InvitationDocument = HydratedDocument<Invitation>;

@Schema({ _id: false })
export class InvitationRedemption {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  at!: Date;
}

@Schema({ timestamps: true, collection: 'invitations' })
export class Invitation {
  @Prop({ type: Types.ObjectId, ref: 'Family', required: true })
  familyId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy!: Types.ObjectId;

  @Prop({ required: true })
  codeHash!: string;

  @Prop({ required: true })
  codeHint!: string;

  @Prop({ required: true, min: 1, max: 20, default: 1 })
  maxUses!: number;

  @Prop({ required: true, min: 0, default: 0 })
  usedCount!: number;

  @Prop({ type: [InvitationRedemption], default: [] })
  redemptions!: InvitationRedemption[];

  @Prop({ required: true })
  expiresAt!: Date;

  @Prop({ required: false })
  revokedAt?: Date;

  @Prop({ required: true })
  purgeAt!: Date;

  createdAt!: Date;
  updatedAt!: Date;
}

export const InvitationSchema = SchemaFactory.createForClass(Invitation);
InvitationSchema.index({ codeHash: 1 }, { unique: true });
InvitationSchema.index({ familyId: 1, createdAt: -1 });
InvitationSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });
