import { Response } from 'express';
import { formatCsvRow } from '../../../common/utils/csv.util';
import { formatUtcDateToYmd } from '../../../common/utils/date.util';
import { formatMinorToMajorDecimal } from '../../../common/utils/money.util';
import { Expense } from '../../expenses/schemas/expense.schema';

type ExportExpenseRow = Pick<
  Expense,
  | 'expenseDate'
  | 'title'
  | 'category'
  | 'amountMinor'
  | 'paymentMethod'
  | 'notes'
  | 'createdBy'
>;

export async function streamExpensesCsv(
  res: Response,
  cursor: AsyncIterable<ExportExpenseRow>,
  usersMap: Map<string, string>,
): Promise<void> {
  // UTF-8 BOM for Excel compatibility with ₹ and Unicode
  res.write('\uFEFF');
  res.write(
    formatCsvRow([
      'Date',
      'Title',
      'Category',
      'Amount',
      'Payment Method',
      'Notes',
      'Member',
    ]),
  );

  let totalMinor = 0;

  for await (const doc of cursor) {
    totalMinor += doc.amountMinor;
    const memberName = usersMap.get(doc.createdBy.toString()) ?? 'Former member';
    res.write(
      formatCsvRow([
        formatUtcDateToYmd(new Date(doc.expenseDate)),
        doc.title,
        doc.category,
        formatMinorToMajorDecimal(doc.amountMinor),
        doc.paymentMethod ?? '',
        doc.notes ?? '',
        memberName,
      ]),
    );
  }

  res.write('\r\n');
  res.write(
    formatCsvRow([
      'Total',
      '',
      '',
      formatMinorToMajorDecimal(totalMinor),
      '',
      '',
      '',
    ]),
  );
  res.end();
}
