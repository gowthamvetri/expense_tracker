import { HttpStatus } from '@nestjs/common';
import { FilterQuery, Types } from 'mongoose';
import { ERROR_CODES } from '../../common/constants/error-codes';
import {
  ALL_TRANSACTION_CATEGORIES,
  TransactionCategory,
} from '../../common/constants/expense-categories';
import { AppException } from '../../common/exceptions/app.exception';
import {
  getMonthUtcRange,
  parseCalendarDateToUtcMidnight,
  parseMonthString,
} from '../../common/utils/date.util';
import { escapeRegex } from '../../common/utils/escape-regex.util';
import { ListExpensesQueryDto } from './dto/list-expenses-query.dto';
import { ExpenseDocument } from './schemas/expense.schema';

const VALID_CATEGORY_SET = new Set<string>(ALL_TRANSACTION_CATEGORIES);

export function buildExpenseFilterQuery(
  familyId: string,
  query: Pick<
    ListExpensesQueryDto,
    'type' | 'month' | 'from' | 'to' | 'category' | 'memberId' | 'q'
  >,
): FilterQuery<ExpenseDocument> {
  const filter: FilterQuery<ExpenseDocument> = {
    familyId: new Types.ObjectId(familyId),
  };

  if (query.type) {
    filter.type = query.type;
  }

  if (query.month) {
    const { year, month } = parseMonthString(query.month);
    const { start, end } = getMonthUtcRange(year, month);
    filter.expenseDate = { $gte: start, $lt: end };
  } else if (query.from || query.to) {
    const dateRange: Record<string, Date> = {};
    if (query.from) {
      dateRange.$gte = parseCalendarDateToUtcMidnight(query.from);
    }
    if (query.to) {
      const toDate = parseCalendarDateToUtcMidnight(query.to);
      const nextDay = new Date(toDate.getTime() + 24 * 60 * 60 * 1000);
      dateRange.$lt = nextDay;
    }
    filter.expenseDate = dateRange;
  }

  if (query.category) {
    const categories = query.category
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    for (const c of categories) {
      if (!VALID_CATEGORY_SET.has(c)) {
        throw new AppException(
          ERROR_CODES.VALIDATION_ERROR,
          HttpStatus.BAD_REQUEST,
          `Invalid category filter: ${c}`,
          [{ field: 'category', message: 'contains invalid category' }],
        );
      }
    }
    if (categories.length > 0) {
      filter.category = { $in: categories as TransactionCategory[] };
    }
  }

  if (query.memberId) {
    filter.createdBy = new Types.ObjectId(query.memberId);
  }

  if (query.q) {
    filter.title = { $regex: escapeRegex(query.q), $options: 'i' };
  }

  return filter;
}

export function buildExpenseSort(
  sort: 'expenseDate' | 'amountMinor' | 'createdAt',
  order: 'asc' | 'desc',
): Record<string, 1 | -1> {
  const dir: 1 | -1 = order === 'asc' ? 1 : -1;
  return { [sort]: dir, _id: dir };
}
