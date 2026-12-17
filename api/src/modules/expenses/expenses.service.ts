import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { DateTime } from 'luxon';
import { Model, Types } from 'mongoose';
import { ERROR_CODES } from '../../common/constants/error-codes';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  TransactionCategory,
  TransactionType,
} from '../../common/constants/expense-categories';
import { AppException } from '../../common/exceptions/app.exception';
import { parseCalendarDateToUtcMidnight } from '../../common/utils/date.util';
import { FamiliesService } from '../families/families.service';
import { MembershipsService } from '../memberships/memberships.service';
import { UsersService } from '../users/users.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { ListExpensesQueryDto } from './dto/list-expenses-query.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ExpenseShape, mapExpenseToShape } from './expenses.mapper';
import {
  buildExpenseFilterQuery,
  buildExpenseSort,
} from './expenses.query-builder';
import { Expense, ExpenseDocument } from './schemas/expense.schema';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectModel(Expense.name)
    private readonly expenseModel: Model<ExpenseDocument>,
    private readonly familiesService: FamiliesService,
    private readonly membershipsService: MembershipsService,
    private readonly usersService: UsersService,
  ) {}

  private validateCategoryForType(
    type: TransactionType,
    category: TransactionCategory,
  ): void {
    const allowed: readonly string[] =
      type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!allowed.includes(category)) {
      throw new AppException(
        ERROR_CODES.VALIDATION_ERROR,
        HttpStatus.BAD_REQUEST,
        `Category "${category}" is not valid for ${type}`,
        [{ field: 'category', message: `invalid category for ${type}` }],
      );
    }
  }

  private validateExpenseDateBounds(dateStr: string, timezone: string): Date {
    const parsed = parseCalendarDateToUtcMidnight(dateStr);
    const minDate = new Date(Date.UTC(2000, 0, 1));
    const tomorrowInTz = DateTime.now()
      .setZone(timezone)
      .plus({ days: 1 })
      .toFormat('yyyy-MM-dd');
    const maxDate = parseCalendarDateToUtcMidnight(tomorrowInTz);

    if (parsed < minDate || parsed > maxDate) {
      throw new AppException(
        ERROR_CODES.VALIDATION_ERROR,
        HttpStatus.BAD_REQUEST,
        'Expense date is out of allowed range',
        [
          {
            field: 'expenseDate',
            message: 'must be between 2000-01-01 and tomorrow',
          },
        ],
      );
    }
    return parsed;
  }

  async create(
    familyId: string,
    userId: string,
    dto: CreateExpenseDto,
  ): Promise<ExpenseShape> {
    const family = await this.familiesService.findById(familyId);
    if (!family) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }

    const type: TransactionType = dto.type ?? 'expense';
    this.validateCategoryForType(type, dto.category);

    const expenseDate = this.validateExpenseDateBounds(
      dto.expenseDate,
      family.timezone,
    );

    const created = await this.expenseModel.create({
      familyId: new Types.ObjectId(familyId),
      createdBy: new Types.ObjectId(userId),
      type,
      title: dto.title,
      amountMinor: dto.amountMinor,
      currency: family.currency,
      category: dto.category,
      expenseDate,
      ...(dto.paymentMethod ? { paymentMethod: dto.paymentMethod } : {}),
      ...(dto.notes ? { notes: dto.notes } : {}),
    });

    const [usersMap, activeMemberIds] = await Promise.all([
      this.usersService.findManyByIds([userId]),
      this.membershipsService.getActiveMemberUserIdsSet(familyId),
    ]);

    return mapExpenseToShape(created, userId, usersMap, activeMemberIds);
  }

  async list(
    familyId: string,
    requesterId: string,
    query: ListExpensesQueryDto,
  ): Promise<{
    items: ExpenseShape[];
    meta: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      totalAmountMinor: number;
    };
  }> {
    if (query.memberId) {
      const validMember =
        await this.membershipsService.hasAnyMembershipRecord(
          familyId,
          query.memberId,
        );
      if (!validMember) {
        throw new AppException(
          ERROR_CODES.MEMBER_NOT_FOUND,
          HttpStatus.BAD_REQUEST,
          'Member does not belong to this family',
        );
      }
    }

    const filter = buildExpenseFilterQuery(familyId, query);
    const sort = buildExpenseSort(query.sort, query.order);
    const skip = (query.page - 1) * query.limit;

    const [docs, aggTotals] = await Promise.all([
      this.expenseModel
        .find(filter)
        .sort(sort)
        .skip(skip)
        .limit(query.limit)
        .exec(),
      this.expenseModel
        .aggregate<{ total: number; totalAmountMinor: number }>([
          { $match: filter },
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              totalAmountMinor: { $sum: '$amountMinor' },
            },
          },
        ])
        .exec(),
    ]);

    const total = aggTotals[0]?.total ?? 0;
    const totalAmountMinor = aggTotals[0]?.totalAmountMinor ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / query.limit));

    const creatorIds = Array.from(
      new Set(docs.map((d) => d.createdBy.toString())),
    );
    const [usersMap, activeMemberIds] = await Promise.all([
      this.usersService.findManyByIds(creatorIds),
      this.membershipsService.getActiveMemberUserIdsSet(familyId),
    ]);

    const items = docs.map((d) =>
      mapExpenseToShape(d, requesterId, usersMap, activeMemberIds),
    );

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
        totalAmountMinor,
      },
    };
  }

  async findOne(
    familyId: string,
    expenseId: string,
    requesterId: string,
  ): Promise<ExpenseShape> {
    const doc = await this.expenseModel
      .findOne({
        _id: new Types.ObjectId(expenseId),
        familyId: new Types.ObjectId(familyId),
      })
      .exec();

    if (!doc) {
      throw new AppException(
        ERROR_CODES.EXPENSE_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Expense not found',
      );
    }

    const [usersMap, activeMemberIds] = await Promise.all([
      this.usersService.findManyByIds([doc.createdBy.toString()]),
      this.membershipsService.getActiveMemberUserIdsSet(familyId),
    ]);

    return mapExpenseToShape(doc, requesterId, usersMap, activeMemberIds);
  }

  async update(
    familyId: string,
    expenseId: string,
    requesterId: string,
    dto: UpdateExpenseDto,
  ): Promise<ExpenseShape> {
    const doc = await this.expenseModel
      .findOne({
        _id: new Types.ObjectId(expenseId),
        familyId: new Types.ObjectId(familyId),
      })
      .exec();

    if (!doc) {
      throw new AppException(
        ERROR_CODES.EXPENSE_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Expense not found',
      );
    }

    if (doc.createdBy.toString() !== requesterId) {
      throw new AppException(
        ERROR_CODES.NOT_EXPENSE_OWNER,
        HttpStatus.FORBIDDEN,
        'You can only edit your own expenses',
      );
    }

    const nextType: TransactionType = dto.type ?? doc.type ?? 'expense';
    const nextCategory: TransactionCategory = dto.category ?? doc.category;
    this.validateCategoryForType(nextType, nextCategory);

    doc.type = nextType;
    doc.category = nextCategory;
    if (dto.title !== undefined) doc.title = dto.title;
    if (dto.amountMinor !== undefined) doc.amountMinor = dto.amountMinor;
    if (dto.paymentMethod !== undefined) doc.paymentMethod = dto.paymentMethod;
    if (dto.notes !== undefined) doc.notes = dto.notes;
    if (dto.expenseDate !== undefined) {
      const family = await this.familiesService.findById(familyId);
      doc.expenseDate = this.validateExpenseDateBounds(
        dto.expenseDate,
        family?.timezone ?? 'Asia/Kolkata',
      );
    }

    await doc.save();

    const [usersMap, activeMemberIds] = await Promise.all([
      this.usersService.findManyByIds([doc.createdBy.toString()]),
      this.membershipsService.getActiveMemberUserIdsSet(familyId),
    ]);

    return mapExpenseToShape(doc, requesterId, usersMap, activeMemberIds);
  }

  async remove(
    familyId: string,
    expenseId: string,
    requesterId: string,
  ): Promise<void> {
    const doc = await this.expenseModel
      .findOne({
        _id: new Types.ObjectId(expenseId),
        familyId: new Types.ObjectId(familyId),
      })
      .exec();

    if (!doc) {
      throw new AppException(
        ERROR_CODES.EXPENSE_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Expense not found',
      );
    }

    if (doc.createdBy.toString() !== requesterId) {
      throw new AppException(
        ERROR_CODES.NOT_EXPENSE_OWNER,
        HttpStatus.FORBIDDEN,
        'You can only delete your own expenses',
      );
    }

    await this.expenseModel
      .deleteOne({
        _id: doc._id,
        familyId: new Types.ObjectId(familyId),
        createdBy: new Types.ObjectId(requesterId),
      })
      .exec();
  }
}
