import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { ERROR_CODES } from '../../common/constants/error-codes';
import { AppException } from '../../common/exceptions/app.exception';
import {
  formatNormalizedInviteCode,
  generateInviteCode,
  normalizeInviteCode,
  sha256Hex,
} from '../../common/utils/crypto.util';
import { FamiliesService, FamilySummaryShape } from '../families/families.service';
import { MembershipsService } from '../memberships/memberships.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { Invitation, InvitationDocument } from './schemas/invitation.schema';

export type InvitationStatus = 'active' | 'used' | 'expired' | 'revoked';

export interface InvitationListItem {
  id: string;
  codeHint: string;
  status: InvitationStatus;
  usedCount: number;
  maxUses: number;
  expiresAt: string;
  createdAt: string;
}

@Injectable()
export class InvitationsService {
  private readonly webUrl: string;

  constructor(
    @InjectModel(Invitation.name)
    private readonly invitationModel: Model<InvitationDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly configService: ConfigService,
    private readonly membershipsService: MembershipsService,
    private readonly familiesService: FamiliesService,
  ) {
    this.webUrl = this.configService.get<string>(
      'app.webUrl',
      'http://localhost:3000',
    );
  }

  async createInvitation(
    familyId: string,
    userId: string,
    dto: CreateInvitationDto,
  ): Promise<{
    id: string;
    code: string;
    link: string;
    expiresAt: string;
    maxUses: number;
  }> {
    const code = generateInviteCode(10);
    const normalized = normalizeInviteCode(code);
    const codeHash = sha256Hex(normalized);
    const codeHint = normalized.slice(-4);
    const expiresAt = new Date(
      Date.now() + dto.expiresInHours * 60 * 60 * 1000,
    );
    const purgeAt = new Date(expiresAt.getTime() + 30 * 24 * 60 * 60 * 1000);

    const doc = await this.invitationModel.create({
      familyId: new Types.ObjectId(familyId),
      createdBy: new Types.ObjectId(userId),
      codeHash,
      codeHint,
      maxUses: dto.maxUses,
      usedCount: 0,
      redemptions: [],
      expiresAt,
      purgeAt,
    });

    const formatted = formatNormalizedInviteCode(normalized);
    return {
      id: doc._id.toString(),
      code: formatted,
      link: `${this.webUrl}/join/${formatted}`,
      expiresAt: expiresAt.toISOString(),
      maxUses: doc.maxUses,
    };
  }

  async listInvitations(familyId: string): Promise<InvitationListItem[]> {
    const docs = await this.invitationModel
      .find({ familyId: new Types.ObjectId(familyId) })
      .sort({ createdAt: -1 })
      .limit(50)
      .exec();

    const now = Date.now();
    return docs.map((doc) => {
      let status: InvitationStatus = 'active';
      if (doc.revokedAt) {
        status = 'revoked';
      } else if (doc.usedCount >= doc.maxUses) {
        status = 'used';
      } else if (doc.expiresAt.getTime() <= now) {
        status = 'expired';
      }

      return {
        id: doc._id.toString(),
        codeHint: doc.codeHint,
        status,
        usedCount: doc.usedCount,
        maxUses: doc.maxUses,
        expiresAt: doc.expiresAt.toISOString(),
        createdAt: doc.createdAt.toISOString(),
      };
    });
  }

  async revokeInvitation(
    familyId: string,
    invitationId: string,
  ): Promise<void> {
    const updated = await this.invitationModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(invitationId),
          familyId: new Types.ObjectId(familyId),
          revokedAt: { $exists: false },
        },
        { $set: { revokedAt: new Date() } },
        { new: true },
      )
      .exec();

    if (!updated) {
      throw new AppException(
        ERROR_CODES.INVITATION_INVALID,
        HttpStatus.NOT_FOUND,
        'Invitation not found',
      );
    }
  }

  async joinFamily(
    userId: string,
    rawCode: string,
  ): Promise<FamilySummaryShape> {
    const normalized = normalizeInviteCode(rawCode);
    if (normalized.length < 6) {
      throw new AppException(
        ERROR_CODES.INVITATION_INVALID,
        HttpStatus.NOT_FOUND,
        'Invitation is invalid or expired',
      );
    }
    const codeHash = sha256Hex(normalized);
    const now = new Date();

    const session = await this.connection.startSession();
    let joinedFamilyId: string | null = null;

    try {
      await session.withTransaction(async () => {
        const invitation = await this.invitationModel
          .findOneAndUpdate(
            {
              codeHash,
              revokedAt: { $exists: false },
              expiresAt: { $gt: now },
              $expr: { $lt: ['$usedCount', '$maxUses'] },
            },
            {
              $inc: { usedCount: 1 },
              $push: {
                redemptions: {
                  userId: new Types.ObjectId(userId),
                  at: now,
                },
              },
            },
            { new: true, session },
          )
          .exec();

        if (!invitation) {
          throw new AppException(
            ERROR_CODES.INVITATION_INVALID,
            HttpStatus.NOT_FOUND,
            'Invitation is invalid or expired',
          );
        }

        await this.membershipsService.activateMemberViaInvitation(
          invitation.familyId,
          userId,
          invitation._id,
          session,
        );

        joinedFamilyId = invitation.familyId.toString();
      });
    } finally {
      await session.endSession();
    }

    return this.familiesService.getFamilyDetails(joinedFamilyId!, 'member');
  }
}
