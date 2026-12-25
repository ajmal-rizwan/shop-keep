import Share from 'react-native-share';
import * as XLSX from 'xlsx';
import {
  buildShiftsWorkbook,
  exportShifts,
} from '../src/services/exportShifts';

const local = (day: number, hour: number, minute = 0) =>
  new Date(2026, 11, day, hour, minute).toISOString();

// Newest first, as the app stores them.
const shifts = [
  { clockIn: local(23, 22), clockOut: local(24, 6, 15) },
  { clockIn: local(22, 9), clockOut: local(22, 17, 30) },
];

test('writes shifts in local time, oldest first, with a total', () => {
  const book = XLSX.read(buildShiftsWorkbook('=Sam', shifts), {
    type: 'base64',
    cellFormula: true,
  });
  const sheet = book.Sheets.Shifts;
  expect(XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false })).toEqual([
    ['Employee', 'Clock in', 'Clock out', 'Hours'],
    ['=Sam', '22 Dec 2026 09:00', '22 Dec 2026 17:30', '8.50'],
    ['=Sam', '23 Dec 2026 22:00', '24 Dec 2026 06:15', '8.25'],
    ['Total', undefined, undefined, '16.75'],
  ]);
  expect(sheet.D4.f).toBe('SUM(D2:D3)');
  expect(sheet.A2.f).toBeUndefined();
});

test('shares an .xlsx file', async () => {
  await exportShifts('Sam', shifts);
  expect(Share.open).toHaveBeenCalledWith(
    expect.objectContaining({
      filenames: [expect.stringMatching(/^shifts-\d{4}-\d\d-\d\d\.xlsx$/)],
    }),
  );
});
