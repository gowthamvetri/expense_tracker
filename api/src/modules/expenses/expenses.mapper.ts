import {
  TransactionCategory,
  TransactionType,
} from '../../common/constants/expense-categories';
import { PaymentMethod } from '../../common/constants/payment-methods';
import { formatUtcDateToYmd } from '../../common/utils/date.util';
import { UserDocument } from '../users/schemas/user.schema';
import { ExpenseDocument } from './schemas/expense.schema';

export interface ExpenseShape {
  id: string;
  familyId: string;
  type: TransactionType;
  title: string;
  amountMinor: number;
  currency: 'INR';
  category: TransactionCategory;
  expenseDate: string;
  paymentMethod?: PaymentMethod;
  notes?: string;
  createdBy: {
    id: string;
    name: string;
    isActiveMember: boolean;
  };
  permissions: {
    canEdit: boolean;
    canDelete: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export function mapExpenseToShape(
  doc: Pick<
    ExpenseDocument,
    | '_id'
    | 'familyId'
    | 'createdBy'
    | 'type'
    | 'title'
    | 'amountMinor'
    | 'currency'
    | 'category'
    | 'expenseDate'
    | 'paymentMethod'
    | 'notes'
    | 'createdAt'
    | 'updatedAt'
  >,
  requesterId: string,
  usersMap: Map<string, UserDocument>,
  activeMemberIds: Set<string>,
): ExpenseShape {
  const creatorId = doc.createdBy.toString();
  const creator = usersMap.get(creatorId);
  const isOwnerOfExpense = creatorId === requesterId;

  return {
    id: doc._id.toString(),
    familyId: doc.familyId.toString(),
    type: doc.type ?? 'expense',
    title: doc.title,
    amountMinor: doc.amountMinor,
    currency: doc.currency,
    category: doc.category,
    expenseDate: formatUtcDateToYmd(new Date(doc.expenseDate)),
    ...(doc.paymentMethod ? { paymentMethod: doc.paymentMethod } : {}),
    ...(doc.notes ? { notes: doc.notes } : {}),
    createdBy: {
      id: creatorId,
      name: creator?.name ?? 'Former member',
      isActiveMember: activeMemberIds.has(creatorId),
    },
    permissions: {
      canEdit: isOwnerOfExpense,
      canDelete: isOwnerOfExpense,
    },
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}
