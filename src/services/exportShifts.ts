import Share from 'react-native-share';
import * as XLSX from 'xlsx';
import { FinishedShift } from './clock';

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Excel stores dates as days since 1900 with no time zone, so use local time. */
function toExcelDate(iso: string): number {
  const date = new Date(iso);
  const localMs = date.getTime() - date.getTimezoneOffset() * 60000;
  return localMs / 86400000 + 25569;
}

/** Builds the .xlsx file as base64. Takes shifts newest first, writes oldest first. */
export function buildShiftsWorkbook(
  employee: string,
  shifts: FinishedShift[],
): string {
  const rows = [...shifts].reverse().map(({ clockIn, clockOut }) => {
    const hours = (Date.parse(clockOut) - Date.parse(clockIn)) / 3600000;
    return [
      employee,
      toExcelDate(clockIn),
      toExcelDate(clockOut),
      Math.round(hours * 100) / 100,
    ];
  });
  const total = rows.reduce((sum, row) => sum + Number(row[3]), 0);

  const sheet = XLSX.utils.aoa_to_sheet([
    ['Employee', 'Clock in', 'Clock out', 'Hours'],
    ...rows,
    ['Total', null, null, total],
  ]);

  const totalRow = rows.length + 2;
  for (let row = 2; row < totalRow; row++) {
    sheet[`B${row}`].z = 'dd mmm yyyy hh:mm';
    sheet[`C${row}`].z = 'dd mmm yyyy hh:mm';
    sheet[`D${row}`].z = '0.00';
  }
  sheet[`D${totalRow}`].z = '0.00';
  if (rows.length > 0) {
    // A formula, so the total updates if someone corrects the hours.
    sheet[`D${totalRow}`].f = `SUM(D2:D${totalRow - 1})`;
  }
  sheet['!cols'] = [{ wch: 24 }, { wch: 19 }, { wch: 19 }, { wch: 8 }];

  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Shifts');
  return XLSX.write(book, { type: 'base64', bookType: 'xlsx' });
}

/** Opens the phone's share menu with the spreadsheet attached. */
export async function exportShifts(
  employee: string,
  shifts: FinishedShift[],
): Promise<void> {
  const base64 = buildShiftsWorkbook(employee, shifts);
  const today = new Date();
  const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
    .map(part => String(part).padStart(2, '0'))
    .join('-');

  await Share.open({
    urls: [`data:${XLSX_MIME};base64,${base64}`],
    filenames: [`shifts-${date}.xlsx`],
    type: XLSX_MIME,
    failOnCancel: false,
    useInternalStorage: true,
  });
}
