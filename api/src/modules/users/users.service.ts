import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as argon2 from 'argon2';
import { Model, Types } from 'mongoose';
import { ERROR_CODES } from '../../common/constants/error-codes';
import { AppException } from '../../common/exceptions/app.exception';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { User, UserDocument } from './schemas/user.schema';

export interface PublicUserShape {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  toPublicUser(user: UserDocument): PublicUserShape {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    };
  }

  async findByEmail(
    email: string,
    includePasswordHash = false,
  ): Promise<UserDocument | null> {
    const query = this.userModel.findOne({ email: email.trim().toLowerCase() });
    if (includePasswordHash) {
      query.select('+passwordHash');
    }
    return query.exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.userModel.findById(id).exec();
  }

  async findManyByIds(ids: string[]): Promise<Map<string, UserDocument>> {
    const validIds = ids
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    if (validIds.length === 0) return new Map();

    const docs = await this.userModel.find({ _id: { $in: validIds } }).exec();
    const map = new Map<string, UserDocument>();
    for (const doc of docs) {
      map.set(doc._id.toString(), doc);
    }
    return map;
  }

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<UserDocument> {
    try {
      return await this.userModel.create({
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        passwordHash: input.passwordHash,
      });
    } catch (err) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: number }).code === 11000
      ) {
        throw new AppException(
          ERROR_CODES.EMAIL_TAKEN,
          HttpStatus.CONFLICT,
          'An account with this email already exists',
        );
      }
      throw err;
    }
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<PublicUserShape> {
    const user = await this.userModel
      .findByIdAndUpdate(
        userId,
        { $set: { name: dto.name.trim() } },
        { new: true },
      )
      .exec();
    if (!user) {
      throw new AppException(
        ERROR_CODES.UNAUTHENTICATED,
        HttpStatus.UNAUTHORIZED,
        'User not found',
      );
    }
    return this.toPublicUser(user);
  }

  async verifyAndUpdatePassword(
    userId: string,
    dto: ChangePasswordDto,
  ): Promise<void> {
    const user = await this.userModel
      .findById(userId)
      .select('+passwordHash')
      .exec();
    if (!user) {
      throw new AppException(
        ERROR_CODES.UNAUTHENTICATED,
        HttpStatus.UNAUTHORIZED,
        'User not found',
      );
    }
    const valid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!valid) {
      throw new AppException(
        ERROR_CODES.CURRENT_PASSWORD_INCORRECT,
        HttpStatus.BAD_REQUEST,
        'Current password is incorrect',
      );
    }
    user.passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    await user.save();
  }
}
