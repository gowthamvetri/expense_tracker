import * as ExcelJS from 'exceljs';
import { Response } from 'express';
import { formatUtcDateToYmd } from '../../../common/utils/date.util';
import { minorToMajorNumber } from '../../../common/utils/money.util';
import { Expense } from '../../expenses/schemas/expense.schema';

type ExportExpenseRow = Pick<
  Expense,
  | 'type'
  | 'expenseDate'
  | 'title'
  | 'category'
  | 'amountMinor'
  | 'paymentMethod'
  | 'notes'
  | 'createdBy'
>;

export async function streamExpensesXlsx(
  res: Response,
  cursor: AsyncIterable<ExportExpenseRow>,
  usersMap: Map<string, string>,
  meta: { familyName: string; month: string },
): Promise<void> {
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream: res,
    useStyles: true,
    useSharedStrings: true,
  });

  const sheet = workbook.addWorksheet('Expenses', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = [
    { header: 'Date', key: 'date', width: 14 },
    { header: 'Type', key: 'type', width: 12 },
    { header: 'Title', key: 'title', width: 32 },
    { header: 'Category', key: 'category', width: 16 },
    { header: 'Amount', key: 'amount', width: 16 },
    { header: 'Payment Method', key: 'paymentMethod', width: 16 },
    { header: 'Notes', key: 'notes', width: 32 },
    { header: 'Member', key: 'member', width: 20 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.commit();

  let rowCount = 0;
  let totalMinor = 0;
  const byCategory = new Map<string, { totalMinor: number; count: number }>();
  const byMember = new Map<string, { name: string; totalMinor: number; count: number }>();

  for await (const doc of cursor) {
    rowCount++;
    totalMinor += doc.amountMinor;
    const memberId = doc.createdBy.toString();
    const memberName = usersMap.get(memberId) ?? 'Former member';
    const ymd = formatUtcDateToYmd(new Date(doc.expenseDate));
    const dateObj = new Date(`${ymd}T00:00:00.000Z`);

    const isIncome = doc.type === 'income';
    const row = sheet.addRow({
      date: dateObj,
      type: isIncome ? 'Income' : 'Expense',
      title: doc.title,
      category: doc.category,
      amount: minorToMajorNumber(doc.amountMinor),
      paymentMethod: doc.paymentMethod ?? '',
      notes: doc.notes ?? '',
      member: memberName,
    });
    row.getCell(1).numFmt = 'dd-mmm-yyyy';
    row.getCell(5).numFmt = '"₹"#,##0.00';
    row.commit();

    const catEntry = byCategory.get(doc.category) ?? { totalMinor: 0, count: 0 };
    catEntry.totalMinor += doc.amountMinor;
    catEntry.count += 1;
    byCategory.set(doc.category, catEntry);

    const memEntry = byMember.get(memberId) ?? {
      name: memberName,
      totalMinor: 0,
      count: 0,
    };
    memEntry.totalMinor += doc.amountMinor;
    memEntry.count += 1;
    byMember.set(memberId, memEntry);
  }

  const lastDataRow = rowCount + 1;
  const totalRow = sheet.addRow({
    date: 'Total',
    amount:
      rowCount > 0
        ? {
            formula: `SUM(E2:E${lastDataRow})`,
            result: minorToMajorNumber(totalMinor),
          }
        : 0,
  });
  totalRow.font = { bold: true };
  totalRow.getCell(5).numFmt = '"₹"#,##0.00';
  totalRow.commit();

  if (rowCount > 0) {
    sheet.autoFilter = `A1:H${lastDataRow}`;
  }
  await sheet.commit();

  // Summary sheet
  const summarySheet = workbook.addWorksheet('Summary');
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 24 },
    { header: 'Value', key: 'value', width: 24 },
    { header: 'Count', key: 'count', width: 12 },
  ];
  summarySheet.getRow(1).font = { bold: true };
  summarySheet.getRow(1).commit();

  summarySheet.addRow({ metric: 'Family', value: meta.familyName }).commit();
  summarySheet.addRow({ metric: 'Month', value: meta.month }).commit();
  const sumRow = summarySheet.addRow({
    metric: 'Total Spent',
    value: minorToMajorNumber(totalMinor),
    count: rowCount,
  });
  sumRow.getCell(2).numFmt = '"₹"#,##0.00';
  sumRow.commit();

  summarySheet.addRow({ metric: '' }).commit();
  const catHeader = summarySheet.addRow({
    metric: 'By Category',
    value: 'Amount',
    count: 'Count',
  });
  catHeader.font = { bold: true };
  catHeader.commit();

  for (const [cat, stats] of Array.from(byCategory.entries()).sort(
    (a, b) => b[1].totalMinor - a[1].totalMinor,
  )) {
    const r = summarySheet.addRow({
      metric: cat,
      value: minorToMajorNumber(stats.totalMinor),
      count: stats.count,
    });
    r.getCell(2).numFmt = '"₹"#,##0.00';
    r.commit();
  }

  summarySheet.addRow({ metric: '' }).commit();
  const memHeader = summarySheet.addRow({
    metric: 'By Member',
    value: 'Amount',
    count: 'Count',
  });
  memHeader.font = { bold: true };
  memHeader.commit();

  for (const stats of Array.from(byMember.values()).sort(
    (a, b) => b.totalMinor - a.totalMinor,
  )) {
    const r = summarySheet.addRow({
      metric: stats.name,
      value: minorToMajorNumber(stats.totalMinor),
      count: stats.count,
    });
    r.getCell(2).numFmt = '"₹"#,##0.00';
    r.commit();
  }

  await summarySheet.commit();
  await workbook.commit();
}
