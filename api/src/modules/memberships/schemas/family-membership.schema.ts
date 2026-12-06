import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type FamilyMembershipDocument = HydratedDocument<FamilyMembership>;

export type FamilyRole = 'owner' | 'member';
export type MembershipStatus = 'active' | 'left' | 'removed';

@Schema({ timestamps: true, collection: 'family_memberships' })
export class FamilyMembership {
  @Prop({ type: Types.ObjectId, ref: 'Family', required: true })
  familyId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, enum: ['owner', 'member'], default: 'member' })
  role!: FamilyRole;

  @Prop({
    required: true,
    enum: ['active', 'left', 'removed'],
    default: 'active',
  })
  status!: MembershipStatus;

  @Prop({ required: true, default: () => new Date() })
  joinedAt!: Date;

  @Prop({ required: false })
  leftAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'Invitation', required: false })
  invitationId?: Types.ObjectId;

  createdAt!: Date;
  updatedAt!: Date;
}

export const FamilyMembershipSchema =
  SchemaFactory.createForClass(FamilyMembership);

FamilyMembershipSchema.index({ familyId: 1, userId: 1 }, { unique: true });
FamilyMembershipSchema.index({ userId: 1, status: 1 });
FamilyMembershipSchema.index({ familyId: 1, status: 1 });
FamilyMembershipSchema.index(
  { familyId: 1 },
  {
    unique: true,
    partialFilterExpression: { role: 'owner', status: 'active' },
  },
);
