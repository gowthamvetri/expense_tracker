import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Response } from 'express';
import { Model, Types } from 'mongoose';
import {
  TransactionCategory,
  TransactionType,
} from '../../common/constants/expense-categories';
import { ERROR_CODES } from '../../common/constants/error-codes';
import { AppException } from '../../common/exceptions/app.exception';
import {
  formatUtcDateToYmd,
  getCurrentMonthInTimezone,
  getMonthUtcRange,
  getPreviousMonth,
  parseMonthString,
} from '../../common/utils/date.util';
import {
  ExpenseShape,
  mapExpenseToShape,
} from '../expenses/expenses.mapper';
import { buildExpenseFilterQuery } from '../expenses/expenses.query-builder';
import { Expense, ExpenseDocument } from '../expenses/schemas/expense.schema';
import { FamiliesService } from '../families/families.service';
import { MembershipsService } from '../memberships/memberships.service';
import { UsersService } from '../users/users.service';
import { MonthlyDaysQueryDto } from './dto/monthly-days-query.dto';
import { streamExpensesCsv } from './exports/csv-exporter';
import { streamExpensesXlsx } from './exports/xlsx-exporter';

const MAX_DAYS_EXPENSES = 2000;
const MAX_EXPORT_ROWS = 20000;

export interface MonthListItem {
  month: string;
  totalMinor: number;
  transactionCount: number;
}

export interface MonthlySummaryResponse {
  month: string;
  currency: 'INR';
  totalMinor: number;
  totalExpenseMinor: number;
  totalIncomeMinor: number;
  netBalanceMinor: number;
  transactionCount: number;
  previousMonthTotalMinor: number;
  topCategory: { category: TransactionCategory; totalMinor: number } | null;
  byCategory: Array<{
    category: TransactionCategory;
    type: TransactionType;
    totalMinor: number;
    count: number;
  }>;
  byMember: Array<{
    userId: string;
    name: string;
    totalMinor: number;
    expenseMinor: number;
    incomeMinor: number;
    count: number;
    isActiveMember: boolean;
  }>;
  daily: Array<{
    date: string;
    totalMinor: number;
    incomeMinor: number;
    count: number;
  }>;
}

export interface MonthlyDaysResponse {
  month: string;
  totalMinor: number;
  transactionCount: number;
  days: Array<{
    date: string;
    totalMinor: number;
    count: number;
    expenses: ExpenseShape[];
  }>;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Expense.name)
    private readonly expenseModel: Model<ExpenseDocument>,
    private readonly familiesService: FamiliesService,
    private readonly membershipsService: MembershipsService,
    private readonly usersService: UsersService,
  ) {}

  async getMonthsList(familyId: string): Promise<MonthListItem[]> {
    const family = await this.familiesService.findById(familyId);
    if (!family) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }

    const rows = await this.expenseModel
      .aggregate<{ _id: string; totalMinor: number; transactionCount: number }>([
        { $match: { familyId: new Types.ObjectId(familyId) } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m',
                date: '$expenseDate',
                timezone: 'UTC',
              },
            },
            totalMinor: { $sum: '$amountMinor' },
            transactionCount: { $sum: 1 },
          },
        },
        { $sort: { _id: -1 } },
      ])
      .exec();

    const currentMonth = getCurrentMonthInTimezone(family.timezone);
    const items: MonthListItem[] = rows.map((r) => ({
      month: r._id,
      totalMinor: r.totalMinor,
      transactionCount: r.transactionCount,
    }));

    if (!items.some((i) => i.month === currentMonth)) {
      items.push({
        month: currentMonth,
        totalMinor: 0,
        transactionCount: 0,
      });
      items.sort((a, b) => b.month.localeCompare(a.month));
    }

    return items;
  }

  async getMonthlySummary(
    familyId: string,
    yearStr: string,
    monthStr: string,
  ): Promise<MonthlySummaryResponse> {
    const { year, month, monthKey } = parseMonthString(`${yearStr}-${monthStr}`);
    const family = await this.familiesService.findById(familyId);
    if (!family) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }

    const { start, end, daysInMonth } = getMonthUtcRange(year, month);
    const prev = getPreviousMonth(year, month);
    const prevRange = getMonthUtcRange(prev.year, prev.month);
    const familyObjId = new Types.ObjectId(familyId);

    const [facetResult, prevTotals] = await Promise.all([
      this.expenseModel
        .aggregate<{
          totals: Array<{
            totalExpenseMinor: number;
            totalIncomeMinor: number;
            count: number;
          }>;
          byCategory: Array<{
            _id: { category: TransactionCategory; type: TransactionType };
            totalMinor: number;
            count: number;
          }>;
          byMember: Array<{
            _id: Types.ObjectId;
            totalMinor: number;
            expenseMinor: number;
            incomeMinor: number;
            count: number;
          }>;
          daily: Array<{
            _id: string;
            totalMinor: number;
            incomeMinor: number;
            count: number;
          }>;
        }>([
          {
            $match: {
              familyId: familyObjId,
              expenseDate: { $gte: start, $lt: end },
            },
          },
          {
            $facet: {
              totals: [
                {
                  $group: {
                    _id: null,
                    totalExpenseMinor: {
                      $sum: {
                        $cond: [
                          { $ne: ['$type', 'income'] },
                          '$amountMinor',
                          0,
                        ],
                      },
                    },
                    totalIncomeMinor: {
                      $sum: {
                        $cond: [
                          { $eq: ['$type', 'income'] },
                          '$amountMinor',
                          0,
                        ],
                      },
                    },
                    count: { $sum: 1 },
                  },
                },
              ],
              byCategory: [
                {
                  $group: {
                    _id: {
                      category: '$category',
                      type: { $ifNull: ['$type', 'expense'] },
                    },
                    totalMinor: { $sum: '$amountMinor' },
                    count: { $sum: 1 },
                  },
                },
                { $sort: { totalMinor: -1, '_id.category': 1 } },
              ],
              byMember: [
                {
                  $group: {
                    _id: '$createdBy',
                    totalMinor: { $sum: '$amountMinor' },
                    expenseMinor: {
                      $sum: {
                        $cond: [
                          { $ne: ['$type', 'income'] },
                          '$amountMinor',
                          0,
                        ],
                      },
                    },
                    incomeMinor: {
                      $sum: {
                        $cond: [
                          { $eq: ['$type', 'income'] },
                          '$amountMinor',
                          0,
                        ],
                      },
                    },
                    count: { $sum: 1 },
                  },
                },
                { $sort: { totalMinor: -1 } },
              ],
              daily: [
                {
                  $group: {
                    _id: {
                      $dateToString: {
                        format: '%Y-%m-%d',
                        date: '$expenseDate',
                        timezone: 'UTC',
                      },
                    },
                    totalMinor: {
                      $sum: {
                        $cond: [
                          { $ne: ['$type', 'income'] },
                          '$amountMinor',
                          0,
                        ],
                      },
                    },
                    incomeMinor: {
                      $sum: {
                        $cond: [
                          { $eq: ['$type', 'income'] },
                          '$amountMinor',
                          0,
                        ],
                      },
                    },
                    count: { $sum: 1 },
                  },
                },
                { $sort: { _id: 1 } },
              ],
            },
          },
        ])
        .exec(),
      this.expenseModel
        .aggregate<{ totalMinor: number }>([
          {
            $match: {
              familyId: familyObjId,
              type: { $ne: 'income' },
              expenseDate: { $gte: prevRange.start, $lt: prevRange.end },
            },
          },
          { $group: { _id: null, totalMinor: { $sum: '$amountMinor' } } },
        ])
        .exec(),
    ]);

    const facet = facetResult[0] ?? {
      totals: [],
      byCategory: [],
      byMember: [],
      daily: [],
    };

    const totalExpenseMinor = facet.totals[0]?.totalExpenseMinor ?? 0;
    const totalIncomeMinor = facet.totals[0]?.totalIncomeMinor ?? 0;
    const netBalanceMinor = totalIncomeMinor - totalExpenseMinor;
    const totalMinor = totalExpenseMinor;
    const transactionCount = facet.totals[0]?.count ?? 0;
    const previousMonthTotalMinor = prevTotals[0]?.totalMinor ?? 0;

    const byCategory = facet.byCategory.map((c) => ({
      category: c._id.category,
      type: c._id.type ?? 'expense',
      totalMinor: c.totalMinor,
      count: c.count,
    }));

    const topExpenseCategory = byCategory.find((c) => c.type === 'expense');
    const topCategory = topExpenseCategory
      ? {
          category: topExpenseCategory.category,
          totalMinor: topExpenseCategory.totalMinor,
        }
      : byCategory.length > 0
        ? { category: byCategory[0].category, totalMinor: byCategory[0].totalMinor }
        : null;

    const memberIds = facet.byMember.map((m) => m._id.toString());
    const [usersMap, activeMemberIds] = await Promise.all([
      this.usersService.findManyByIds(memberIds),
      this.membershipsService.getActiveMemberUserIdsSet(familyId),
    ]);

    const byMember = facet.byMember.map((m) => {
      const uid = m._id.toString();
      return {
        userId: uid,
        name: usersMap.get(uid)?.name ?? 'Former member',
        totalMinor: m.totalMinor,
        expenseMinor: m.expenseMinor,
        incomeMinor: m.incomeMinor,
        count: m.count,
        isActiveMember: activeMemberIds.has(uid),
      };
    });

    const dailyMap = new Map<
      string,
      { totalMinor: number; incomeMinor: number; count: number }
    >();
    for (const d of facet.daily) {
      dailyMap.set(d._id, {
        totalMinor: d.totalMinor,
        incomeMinor: d.incomeMinor,
        count: d.count,
      });
    }

    const daily: MonthlySummaryResponse['daily'] = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${monthKey}-${String(day).padStart(2, '0')}`;
      const found = dailyMap.get(dateStr);
      daily.push({
        date: dateStr,
        totalMinor: found?.totalMinor ?? 0,
        incomeMinor: found?.incomeMinor ?? 0,
        count: found?.count ?? 0,
      });
    }

    return {
      month: monthKey,
      currency: family.currency,
      totalMinor,
      totalExpenseMinor,
      totalIncomeMinor,
      netBalanceMinor,
      transactionCount,
      previousMonthTotalMinor,
      topCategory,
      byCategory,
      byMember,
      daily,
    };
  }

  async getMonthlyDays(
    familyId: string,
    yearStr: string,
    monthStr: string,
    requesterId: string,
    query: MonthlyDaysQueryDto,
  ): Promise<MonthlyDaysResponse> {
    const { monthKey } = parseMonthString(`${yearStr}-${monthStr}`);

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

    const filter = buildExpenseFilterQuery(familyId, {
      month: monthKey,
      category: query.category,
      memberId: query.memberId,
      q: query.q,
    });

    const count = await this.expenseModel.countDocuments(filter).exec();
    if (count > MAX_DAYS_EXPENSES) {
      throw new AppException(
        ERROR_CODES.MONTH_TOO_LARGE,
        HttpStatus.UNPROCESSABLE_ENTITY,
        `Month has more than ${MAX_DAYS_EXPENSES} expenses; please narrow your filters`,
      );
    }

    const sortDir: 1 | -1 = query.order === 'asc' ? 1 : -1;
    const grouped = await this.expenseModel
      .aggregate<{
        _id: Date;
        totalMinor: number;
        count: number;
        expenses: ExpenseDocument[];
      }>([
        { $match: filter },
        { $sort: { expenseDate: sortDir, createdAt: sortDir, _id: sortDir } },
        {
          $group: {
            _id: '$expenseDate',
            totalMinor: { $sum: '$amountMinor' },
            count: { $sum: 1 },
            expenses: { $push: '$$ROOT' },
          },
        },
        { $sort: { _id: sortDir } },
      ])
      .exec();

    const allCreatorIds = new Set<string>();
    let totalMinor = 0;
    let transactionCount = 0;
    for (const g of grouped) {
      totalMinor += g.totalMinor;
      transactionCount += g.count;
      for (const e of g.expenses) {
        allCreatorIds.add(e.createdBy.toString());
      }
    }

    const [usersMap, activeMemberIds] = await Promise.all([
      this.usersService.findManyByIds(Array.from(allCreatorIds)),
      this.membershipsService.getActiveMemberUserIdsSet(familyId),
    ]);

    const days = grouped.map((g) => ({
      date: formatUtcDateToYmd(new Date(g._id)),
      totalMinor: g.totalMinor,
      count: g.count,
      expenses: g.expenses.map((e) =>
        mapExpenseToShape(e, requesterId, usersMap, activeMemberIds),
      ),
    }));

    return {
      month: monthKey,
      totalMinor,
      transactionCount,
      days,
    };
  }

  async exportMonth(
    familyId: string,
    monthStr: string,
    format: 'csv' | 'xlsx',
    res: Response,
  ): Promise<void> {
    const { year, month, monthKey } = parseMonthString(monthStr);
    const family = await this.familiesService.findById(familyId);
    if (!family) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }

    const { start, end } = getMonthUtcRange(year, month);
    const filter = {
      familyId: new Types.ObjectId(familyId),
      expenseDate: { $gte: start, $lt: end },
    };

    const count = await this.expenseModel.countDocuments(filter).exec();
    if (count > MAX_EXPORT_ROWS) {
      throw new AppException(
        ERROR_CODES.MONTH_TOO_LARGE,
        HttpStatus.UNPROCESSABLE_ENTITY,
        `Export exceeds ${MAX_EXPORT_ROWS} rows`,
      );
    }

    const creatorIds = await this.expenseModel
      .distinct('createdBy', filter)
      .exec();
    const userDocsMap = await this.usersService.findManyByIds(
      creatorIds.map((id) => id.toString()),
    );
    const usersMap = new Map<string, string>();
    for (const [id, user] of userDocsMap.entries()) {
      usersMap.set(id, user.name);
    }

    const slug =
      family.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'family';
    const filename = `${slug}_${monthKey}.${format}`;

    res.setHeader(
      'Content-Type',
      format === 'csv'
        ? 'text/csv; charset=utf-8'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    );
    res.setHeader('Cache-Control', 'no-store');

    const cursor = this.expenseModel
      .find(filter)
      .sort({ expenseDate: 1, createdAt: 1, _id: 1 })
      .lean()
      .cursor();

    if (format === 'csv') {
      await streamExpensesCsv(res, cursor, usersMap);
    } else {
      await streamExpensesXlsx(res, cursor, usersMap, {
        familyName: family.name,
        month: monthKey,
      });
    }
  }
}
