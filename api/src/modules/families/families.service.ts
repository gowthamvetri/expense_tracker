import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { ERROR_CODES } from '../../common/constants/error-codes';
import { AppException } from '../../common/exceptions/app.exception';
import { isValidIanaTimezone } from '../../common/utils/date.util';
import {
  MAX_FAMILIES_PER_USER,
  MembershipsService,
} from '../memberships/memberships.service';
import { FamilyRole } from '../memberships/schemas/family-membership.schema';
import { CreateFamilyDto } from './dto/create-family.dto';
import { UpdateFamilyDto } from './dto/update-family.dto';
import { Family, FamilyDocument } from './schemas/family.schema';

export interface FamilySummaryShape {
  id: string;
  name: string;
  currency: 'INR';
  timezone: string;
  role: FamilyRole;
  memberCount: number;
  createdAt?: string;
}

@Injectable()
export class FamiliesService {
  constructor(
    @InjectModel(Family.name)
    private readonly familyModel: Model<FamilyDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly membershipsService: MembershipsService,
  ) {}

  async findById(familyId: string): Promise<FamilyDocument | null> {
    if (!Types.ObjectId.isValid(familyId)) return null;
    return this.familyModel.findById(familyId).exec();
  }

  async createFamily(
    userId: string,
    dto: CreateFamilyDto,
  ): Promise<FamilySummaryShape> {
    const activeCount =
      await this.membershipsService.countActiveFamiliesForUser(userId);
    if (activeCount >= MAX_FAMILIES_PER_USER) {
      throw new AppException(
        ERROR_CODES.FAMILY_LIMIT_REACHED,
        HttpStatus.CONFLICT,
        `You can belong to at most ${MAX_FAMILIES_PER_USER} families`,
      );
    }

    const session = await this.connection.startSession();
    let createdFamily: FamilyDocument | null = null;

    try {
      await session.withTransaction(async () => {
        const countInTx =
          await this.membershipsService.countActiveFamiliesForUser(
            userId,
            session,
          );
        if (countInTx >= MAX_FAMILIES_PER_USER) {
          throw new AppException(
            ERROR_CODES.FAMILY_LIMIT_REACHED,
            HttpStatus.CONFLICT,
            `You can belong to at most ${MAX_FAMILIES_PER_USER} families`,
          );
        }

        const [family] = await this.familyModel.create(
          [
            {
              name: dto.name,
              currency: dto.currency ?? 'INR',
              timezone: 'Asia/Kolkata',
              createdBy: new Types.ObjectId(userId),
              ...(dto.googleScriptUrl
                ? { googleScriptUrl: dto.googleScriptUrl }
                : {}),
              ...(dto.googleSheetsSecret
                ? { googleSheetsSecret: dto.googleSheetsSecret }
                : {}),
            },
          ],
          { session },
        );
        await this.membershipsService.createOwnerMembership(
          family._id,
          userId,
          session,
        );
        createdFamily = family;
      });
    } finally {
      await session.endSession();
    }

    const family = createdFamily!;
    return {
      id: family._id.toString(),
      name: family.name,
      currency: family.currency,
      timezone: family.timezone,
      role: 'owner',
      memberCount: 1,
      createdAt: family.createdAt.toISOString(),
    };
  }

  async listMyFamilies(userId: string): Promise<FamilySummaryShape[]> {
    const memberships =
      await this.membershipsService.findActiveMembershipsForUser(userId);
    if (memberships.length === 0) return [];

    const familyIds = memberships.map((m) => m.familyId);
    const [families, memberCounts] = await Promise.all([
      this.familyModel.find({ _id: { $in: familyIds } }).exec(),
      this.membershipsService.countActiveMembersByFamilyIds(familyIds),
    ]);

    const familyMap = new Map<string, FamilyDocument>();
    for (const f of families) {
      familyMap.set(f._id.toString(), f);
    }

    const result: FamilySummaryShape[] = [];
    for (const m of memberships) {
      const f = familyMap.get(m.familyId.toString());
      if (!f) continue;
      result.push({
        id: f._id.toString(),
        name: f.name,
        currency: f.currency,
        timezone: f.timezone,
        role: m.role,
        memberCount: memberCounts.get(f._id.toString()) ?? 1,
      });
    }
    return result;
  }

  async getFamilyDetails(
    familyId: string,
    role: FamilyRole,
  ): Promise<FamilySummaryShape> {
    const family = await this.findById(familyId);
    if (!family) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }
    const memberCount =
      await this.membershipsService.countActiveMembers(familyId);
    return {
      id: family._id.toString(),
      name: family.name,
      currency: family.currency,
      timezone: family.timezone,
      role,
      memberCount,
      createdAt: family.createdAt.toISOString(),
    };
  }

  async updateFamily(
    familyId: string,
    role: FamilyRole,
    dto: UpdateFamilyDto,
  ): Promise<FamilySummaryShape> {
    if (dto.timezone !== undefined && !isValidIanaTimezone(dto.timezone)) {
      throw new AppException(
        ERROR_CODES.VALIDATION_ERROR,
        HttpStatus.BAD_REQUEST,
        'Invalid timezone',
        [{ field: 'timezone', message: 'must be a valid IANA timezone' }],
      );
    }

    const updateFields: Partial<Family> = {};
    if (dto.name !== undefined) updateFields.name = dto.name;
    if (dto.timezone !== undefined) updateFields.timezone = dto.timezone;

    const updated = await this.familyModel
      .findByIdAndUpdate(familyId, { $set: updateFields }, { new: true })
      .exec();
    if (!updated) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }
    const memberCount =
      await this.membershipsService.countActiveMembers(familyId);
    return {
      id: updated._id.toString(),
      name: updated.name,
      currency: updated.currency,
      timezone: updated.timezone,
      role,
      memberCount,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  async deleteFamily(familyId: string, confirmName: string): Promise<void> {
    const family = await this.findById(familyId);
    if (!family) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }
    if (family.name !== confirmName) {
      throw new AppException(
        ERROR_CODES.CONFIRMATION_MISMATCH,
        HttpStatus.BAD_REQUEST,
        'Confirmation name does not match family name',
      );
    }

    const familyObjId = new Types.ObjectId(familyId);
    const session = await this.connection.startSession();
    try {
      await session.withTransaction(async () => {
        const db = this.connection.db;
        if (db) {
          await db
            .collection('expenses')
            .deleteMany({ familyId: familyObjId }, { session });
          await db
            .collection('invitations')
            .deleteMany({ familyId: familyObjId }, { session });
          await db
            .collection('family_memberships')
            .deleteMany({ familyId: familyObjId }, { session });
        }
        await this.familyModel
          .deleteOne({ _id: familyObjId }, { session })
          .exec();
      });
    } finally {
      await session.endSession();
    }
  }
}
