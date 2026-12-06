import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, Model, Types } from 'mongoose';
import { ERROR_CODES } from '../../common/constants/error-codes';
import { AppException } from '../../common/exceptions/app.exception';
import { UsersService } from '../users/users.service';
import {
  FamilyMembership,
  FamilyMembershipDocument,
  FamilyRole,
} from './schemas/family-membership.schema';

export const MAX_FAMILIES_PER_USER = 10;

export interface MemberItemShape {
  userId: string;
  name: string;
  email: string;
  role: FamilyRole;
  joinedAt: string;
}

@Injectable()
export class MembershipsService {
  constructor(
    @InjectModel(FamilyMembership.name)
    private readonly membershipModel: Model<FamilyMembershipDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly usersService: UsersService,
  ) {}

  async findActiveMembership(
    familyId: string,
    userId: string,
  ): Promise<FamilyMembershipDocument | null> {
    if (!Types.ObjectId.isValid(familyId) || !Types.ObjectId.isValid(userId)) {
      return null;
    }
    return this.membershipModel
      .findOne({
        familyId: new Types.ObjectId(familyId),
        userId: new Types.ObjectId(userId),
        status: 'active',
      })
      .exec();
  }

  async countActiveFamiliesForUser(
    userId: string,
    session?: ClientSession,
  ): Promise<number> {
    return this.membershipModel
      .countDocuments({
        userId: new Types.ObjectId(userId),
        status: 'active',
      })
      .session(session ?? null)
      .exec();
  }

  async findActiveMembershipsForUser(
    userId: string,
  ): Promise<FamilyMembershipDocument[]> {
    return this.membershipModel
      .find({ userId: new Types.ObjectId(userId), status: 'active' })
      .sort({ joinedAt: 1 })
      .exec();
  }

  async countActiveMembersByFamilyIds(
    familyIds: Types.ObjectId[],
  ): Promise<Map<string, number>> {
    if (familyIds.length === 0) return new Map();
    const rows = await this.membershipModel
      .aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { familyId: { $in: familyIds }, status: 'active' } },
        { $group: { _id: '$familyId', count: { $sum: 1 } } },
      ])
      .exec();
    const map = new Map<string, number>();
    for (const r of rows) {
      map.set(r._id.toString(), r.count);
    }
    return map;
  }

  async countActiveMembers(familyId: string): Promise<number> {
    return this.membershipModel
      .countDocuments({
        familyId: new Types.ObjectId(familyId),
        status: 'active',
      })
      .exec();
  }

  async getActiveMemberUserIdsSet(familyId: string): Promise<Set<string>> {
    const docs = await this.membershipModel
      .find({ familyId: new Types.ObjectId(familyId), status: 'active' })
      .select('userId')
      .lean()
      .exec();
    return new Set(docs.map((d) => d.userId.toString()));
  }

  async hasAnyMembershipRecord(
    familyId: string,
    userId: string,
  ): Promise<boolean> {
    if (!Types.ObjectId.isValid(userId)) return false;
    const exists = await this.membershipModel
      .exists({
        familyId: new Types.ObjectId(familyId),
        userId: new Types.ObjectId(userId),
      })
      .exec();
    return Boolean(exists);
  }

  async createOwnerMembership(
    familyId: Types.ObjectId,
    userId: string,
    session?: ClientSession,
  ): Promise<FamilyMembershipDocument> {
    const [doc] = await this.membershipModel.create(
      [
        {
          familyId,
          userId: new Types.ObjectId(userId),
          role: 'owner',
          status: 'active',
          joinedAt: new Date(),
        },
      ],
      { session },
    );
    return doc;
  }

  async activateMemberViaInvitation(
    familyId: Types.ObjectId,
    userId: string,
    invitationId: Types.ObjectId,
    session?: ClientSession,
  ): Promise<FamilyMembershipDocument> {
    const userObjId = new Types.ObjectId(userId);
    const existing = await this.membershipModel
      .findOne({ familyId, userId: userObjId })
      .session(session ?? null)
      .exec();

    if (existing && existing.status === 'active') {
      throw new AppException(
        ERROR_CODES.ALREADY_MEMBER,
        HttpStatus.CONFLICT,
        'You are already a member of this family',
      );
    }

    const activeCount = await this.countActiveFamiliesForUser(userId, session);
    if (activeCount >= MAX_FAMILIES_PER_USER) {
      throw new AppException(
        ERROR_CODES.FAMILY_LIMIT_REACHED,
        HttpStatus.CONFLICT,
        `You can belong to at most ${MAX_FAMILIES_PER_USER} families`,
      );
    }

    if (existing) {
      existing.status = 'active';
      existing.role = 'member';
      existing.joinedAt = new Date();
      existing.leftAt = undefined;
      existing.invitationId = invitationId;
      await existing.save({ session });
      return existing;
    }

    const [created] = await this.membershipModel.create(
      [
        {
          familyId,
          userId: userObjId,
          role: 'member',
          status: 'active',
          joinedAt: new Date(),
          invitationId,
        },
      ],
      { session },
    );
    return created;
  }

  async listMembers(familyId: string): Promise<MemberItemShape[]> {
    const memberships = await this.membershipModel
      .find({ familyId: new Types.ObjectId(familyId), status: 'active' })
      .sort({ role: -1, joinedAt: 1 })
      .exec();

    const userIds = memberships.map((m) => m.userId.toString());
    const usersMap = await this.usersService.findManyByIds(userIds);

    return memberships.map((m) => {
      const user = usersMap.get(m.userId.toString());
      return {
        userId: m.userId.toString(),
        name: user?.name ?? 'Unknown',
        email: user?.email ?? '',
        role: m.role,
        joinedAt: m.joinedAt.toISOString(),
      };
    });
  }

  async removeMember(
    familyId: string,
    actorUserId: string,
    targetUserId: string,
  ): Promise<void> {
    if (actorUserId === targetUserId) {
      throw new AppException(
        ERROR_CODES.CANNOT_REMOVE_SELF,
        HttpStatus.BAD_REQUEST,
        'Owner cannot remove themselves',
      );
    }

    const target = await this.membershipModel
      .findOne({
        familyId: new Types.ObjectId(familyId),
        userId: new Types.ObjectId(targetUserId),
        status: 'active',
      })
      .exec();

    if (!target) {
      throw new AppException(
        ERROR_CODES.MEMBER_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Member not found',
      );
    }

    target.status = 'removed';
    target.leftAt = new Date();
    await target.save();
  }

  async leaveFamily(familyId: string, userId: string): Promise<void> {
    const membership = await this.findActiveMembership(familyId, userId);
    if (!membership) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }

    if (membership.role === 'owner') {
      throw new AppException(
        ERROR_CODES.OWNER_MUST_TRANSFER_OWNERSHIP,
        HttpStatus.CONFLICT,
        'Transfer ownership to another member before leaving the family',
      );
    }

    membership.status = 'left';
    membership.leftAt = new Date();
    await membership.save();
  }

  async transferOwnership(
    familyId: string,
    currentOwnerId: string,
    targetUserId: string,
  ): Promise<MemberItemShape[]> {
    if (currentOwnerId === targetUserId) {
      throw new AppException(
        ERROR_CODES.ALREADY_OWNER,
        HttpStatus.BAD_REQUEST,
        'User is already the owner',
      );
    }

    const session = await this.connection.startSession();
    try {
      await session.withTransaction(async () => {
        const familyObjId = new Types.ObjectId(familyId);
        const currentOwner = await this.membershipModel
          .findOne({
            familyId: familyObjId,
            userId: new Types.ObjectId(currentOwnerId),
            status: 'active',
            role: 'owner',
          })
          .session(session)
          .exec();

        if (!currentOwner) {
          throw new AppException(
            ERROR_CODES.INSUFFICIENT_FAMILY_ROLE,
            HttpStatus.FORBIDDEN,
            'Only the family owner can transfer ownership',
          );
        }

        const targetMember = await this.membershipModel
          .findOne({
            familyId: familyObjId,
            userId: new Types.ObjectId(targetUserId),
            status: 'active',
          })
          .session(session)
          .exec();

        if (!targetMember) {
          throw new AppException(
            ERROR_CODES.MEMBER_NOT_FOUND,
            HttpStatus.NOT_FOUND,
            'Target member not found',
          );
        }

        // Demote first so the partial unique owner index is never violated
        currentOwner.role = 'member';
        await currentOwner.save({ session });

        targetMember.role = 'owner';
        await targetMember.save({ session });
      });
    } finally {
      await session.endSession();
    }

    return this.listMembers(familyId);
  }
}
