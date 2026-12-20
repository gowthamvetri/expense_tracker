import { HttpStatus, Injectable } from '@nestjs/common';
import { Response } from 'express';
import {
  TransactionCategory,
  TransactionType,
} from '../../common/constants/expense-categories';
import { ERROR_CODES } from '../../common/constants/error-codes';
import { PaymentMethod } from '../../common/constants/payment-methods';
import { AppException } from '../../common/exceptions/app.exception';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-request.interface';
import {
  formatUtcDateToYmd,
  getCurrentMonthInTimezone,
  getMonthUtcRange,
  getPreviousMonth,
  parseMonthString,
} from '../../common/utils/date.util';
import { EntriesService, SheetEntry } from '../entries/entries.service';
import { ExpenseShape } from '../expenses/expenses.mapper';
import { FamiliesService } from '../families/families.service';
import { MonthlyDaysQueryDto } from './dto/monthly-days-query.dto';
import { streamExpensesCsv } from './exports/csv-exporter';
import { streamExpensesXlsx } from './exports/xlsx-exporter';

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

function normalizeYmd(rawDate: string): string {
  if (!rawDate) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) return rawDate;
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate.slice(0, 10);
  return formatUtcDateToYmd(parsed);
}

function toExpenseShape(
  entry: SheetEntry,
  familyId: string,
  currentUserEmail: string,
): ExpenseShape {
  const canManage =
    entry.submittedBy.toLowerCase() === currentUserEmail.toLowerCase();
  return {
    id: entry.id,
    familyId,
    type: (entry.type === 'income' ? 'income' : 'expense') as TransactionType,
    title: entry.title,
    amountMinor: Number(entry.amountMinor || 0),
    currency: 'INR',
    category: entry.category as TransactionCategory,
    expenseDate: normalizeYmd(entry.expenseDate),
    paymentMethod: (entry.paymentMethod || undefined) as
      | PaymentMethod
      | undefined,
    notes: entry.notes || undefined,
    createdBy: {
      id: entry.submittedBy,
      name: entry.userName || entry.submittedBy,
      isActiveMember: true,
    },
    permissions: {
      canEdit: canManage,
      canDelete: canManage,
    },
    createdAt: entry.submittedAt,
    updatedAt: entry.updatedAt || entry.submittedAt,
  };
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly entriesService: EntriesService,
    private readonly familiesService: FamiliesService,
  ) {}

  async getMonthsList(
    familyId: string,
    user: AuthenticatedUser,
  ): Promise<MonthListItem[]> {
    const family = await this.familiesService.findById(familyId);
    if (!family) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }

    const entries = await this.entriesService.list(user, familyId);
    const byMonth = new Map<
      string,
      { totalMinor: number; transactionCount: number }
    >();

    for (const entry of entries) {
      const ymd = normalizeYmd(entry.expenseDate);
      const monthKey = ymd.slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(monthKey)) continue;
      const existing = byMonth.get(monthKey) ?? {
        totalMinor: 0,
        transactionCount: 0,
      };
      existing.totalMinor += Number(entry.amountMinor || 0);
      existing.transactionCount += 1;
      byMonth.set(monthKey, existing);
    }

    const currentMonth = getCurrentMonthInTimezone(family.timezone);
    if (!byMonth.has(currentMonth)) {
      byMonth.set(currentMonth, { totalMinor: 0, transactionCount: 0 });
    }

    return Array.from(byMonth.entries())
      .map(([month, stats]) => ({
        month,
        totalMinor: stats.totalMinor,
        transactionCount: stats.transactionCount,
      }))
      .sort((a, b) => b.month.localeCompare(a.month));
  }

  async getMonthlySummary(
    familyId: string,
    yearStr: string,
    monthStr: string,
    user: AuthenticatedUser,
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

    const { daysInMonth } = getMonthUtcRange(year, month);
    const prev = getPreviousMonth(year, month);

    const entries = await this.entriesService.list(user, familyId);

    let totalExpenseMinor = 0;
    let totalIncomeMinor = 0;
    let transactionCount = 0;
    let previousMonthTotalMinor = 0;

    const categoryMap = new Map<
      string,
      {
        category: TransactionCategory;
        type: TransactionType;
        totalMinor: number;
        count: number;
      }
    >();
    const memberMap = new Map<
      string,
      {
        userId: string;
        name: string;
        expenseMinor: number;
        incomeMinor: number;
        count: number;
      }
    >();
    const dailyMap = new Map<
      string,
      { totalMinor: number; incomeMinor: number; count: number }
    >();

    for (const entry of entries) {
      const ymd = normalizeYmd(entry.expenseDate);
      const entryMonth = ymd.slice(0, 7);
      const amount = Number(entry.amountMinor || 0);
      const type: TransactionType =
        entry.type === 'income' ? 'income' : 'expense';

      if (entryMonth === prev.monthKey) {
        if (type === 'expense') {
          previousMonthTotalMinor += amount;
        }
        continue;
      }

      if (entryMonth !== monthKey) continue;

      transactionCount += 1;
      if (type === 'income') {
        totalIncomeMinor += amount;
      } else {
        totalExpenseMinor += amount;
      }

      const catKey = `${type}:${entry.category}`;
      const catStats = categoryMap.get(catKey) ?? {
        category: entry.category as TransactionCategory,
        type,
        totalMinor: 0,
        count: 0,
      };
      catStats.totalMinor += amount;
      catStats.count += 1;
      categoryMap.set(catKey, catStats);

      const memberId = entry.submittedBy || 'unknown';
      const memberStats = memberMap.get(memberId) ?? {
        userId: memberId,
        name: entry.userName || memberId,
        expenseMinor: 0,
        incomeMinor: 0,
        count: 0,
      };
      if (type === 'income') {
        memberStats.incomeMinor += amount;
      } else {
        memberStats.expenseMinor += amount;
      }
      memberStats.count += 1;
      memberMap.set(memberId, memberStats);

      const dayStats = dailyMap.get(ymd) ?? {
        totalMinor: 0,
        incomeMinor: 0,
        count: 0,
      };
      if (type === 'income') {
        dayStats.incomeMinor += amount;
      } else {
        dayStats.totalMinor += amount;
      }
      dayStats.count += 1;
      dailyMap.set(ymd, dayStats);
    }

    const byCategory = Array.from(categoryMap.values()).sort(
      (a, b) => b.totalMinor - a.totalMinor,
    );

    const expenseCategories = byCategory.filter((c) => c.type === 'expense');
    const topCategory =
      expenseCategories.length > 0
        ? {
            category: expenseCategories[0].category,
            totalMinor: expenseCategories[0].totalMinor,
          }
        : null;

    const byMember = Array.from(memberMap.values())
      .map((m) => ({
        userId: m.userId,
        name: m.name,
        totalMinor: m.expenseMinor,
        expenseMinor: m.expenseMinor,
        incomeMinor: m.incomeMinor,
        count: m.count,
        isActiveMember: true,
      }))
      .sort((a, b) => b.totalMinor - a.totalMinor);

    const daily: MonthlySummaryResponse['daily'] = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${monthKey}-${String(day).padStart(2, '0')}`;
      const d = dailyMap.get(date);
      daily.push({
        date,
        totalMinor: d ? d.totalMinor : 0,
        incomeMinor: d ? d.incomeMinor : 0,
        count: d ? d.count : 0,
      });
    }

    return {
      month: monthKey,
      currency: 'INR',
      totalMinor: totalExpenseMinor,
      totalExpenseMinor,
      totalIncomeMinor,
      netBalanceMinor: totalIncomeMinor - totalExpenseMinor,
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
    user: AuthenticatedUser,
    query: MonthlyDaysQueryDto,
  ): Promise<MonthlyDaysResponse> {
    const { monthKey } = parseMonthString(`${yearStr}-${monthStr}`);
    const family = await this.familiesService.findById(familyId);
    if (!family) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }

    const entries = await this.entriesService.list(user, familyId);
    const filtered = entries
      .map((e) => toExpenseShape(e, familyId, user.email))
      .filter((e) => {
        if (!e.expenseDate.startsWith(monthKey)) return false;
        if (query.category && e.category !== query.category) return false;
        return true;
      })
      .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));

    const dayMap = new Map<
      string,
      { totalMinor: number; count: number; expenses: ExpenseShape[] }
    >();
    let totalMinor = 0;

    for (const shape of filtered) {
      totalMinor += shape.amountMinor;
      const bucket = dayMap.get(shape.expenseDate) ?? {
        totalMinor: 0,
        count: 0,
        expenses: [],
      };
      bucket.totalMinor += shape.amountMinor;
      bucket.count += 1;
      bucket.expenses.push(shape);
      dayMap.set(shape.expenseDate, bucket);
    }

    const days = Array.from(dayMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, bucket]) => ({
        date,
        totalMinor: bucket.totalMinor,
        count: bucket.count,
        expenses: bucket.expenses,
      }));

    return {
      month: monthKey,
      totalMinor,
      transactionCount: filtered.length,
      days,
    };
  }

  async exportMonth(
    familyId: string,
    monthStr: string,
    format: 'csv' | 'xlsx',
    user: AuthenticatedUser,
    res: Response,
  ): Promise<void> {
    const { monthKey } = parseMonthString(monthStr);
    const family = await this.familiesService.findById(familyId);
    if (!family) {
      throw new AppException(
        ERROR_CODES.FAMILY_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        'Family not found',
      );
    }

    const entries = await this.entriesService.list(user, familyId);
    const monthEntries = entries.filter(
      (e) => normalizeYmd(e.expenseDate).slice(0, 7) === monthKey,
    );

    const safeName = family.name
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');
    const filename = `enpence-${safeName || 'family'}-${monthKey}.${format}`;

    res.setHeader(
      'Content-Type',
      format === 'csv'
        ? 'text/csv; charset=utf-8'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`,
    );

    const usersMap = new Map<string, string>();
    const docs = monthEntries.map((e) => {
      usersMap.set(e.submittedBy, e.userName || e.submittedBy);
      return {
        _id: e.id,
        type: e.type,
        title: e.title,
        amountMinor: e.amountMinor,
        currency: e.currency,
        category: e.category,
        paymentMethod: e.paymentMethod,
        expenseDate: new Date(normalizeYmd(e.expenseDate)),
        notes: e.notes,
        createdBy: e.submittedBy,
        createdAt: new Date(e.submittedAt),
      };
    });

    async function* arrayCursor() {
      for (const doc of docs) {
        yield doc;
      }
    }

    if (format === 'csv') {
      await streamExpensesCsv(res, arrayCursor() as never, usersMap);
    } else {
      await streamExpensesXlsx(res, arrayCursor() as never, usersMap, {
        familyName: family.name,
        month: monthKey,
      });
    }
  }
}
