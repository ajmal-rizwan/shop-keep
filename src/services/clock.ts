import AsyncStorage from '@react-native-async-storage/async-storage';
import { workplace } from '../config/workplace';
import { assertAtWorkplace } from './location';

/** Times are ISO strings. clockOut is null while the shift is in progress. */
export type ClockRecord = { clockIn: string; clockOut: string | null };
export type FinishedShift = { clockIn: string; clockOut: string };

function roundTime(iso: string): string {
  const step = workplace.roundToMinutes * 60000;
  return new Date(Math.round(Date.parse(iso) / step) * step).toISOString();
}

/**
 * Finished shifts with rounded times, for display and export.
 * The exact times stay in storage.
 */
export function finishedShifts(records: ClockRecord[]): FinishedShift[] {
  return records.flatMap(({ clockIn, clockOut }) =>
    clockOut === null
      ? []
      : [{ clockIn: roundTime(clockIn), clockOut: roundTime(clockOut) }],
  );
}

// Stored on this phone only, until a backend exists.
const storageKey = (userId: string) => `clock-records:${userId}`;

/** Newest first. */
export async function loadRecords(userId: string): Promise<ClockRecord[]> {
  const json = await AsyncStorage.getItem(storageKey(userId));
  return json ? JSON.parse(json) : [];
}

/** Clocks in, or out if a shift is in progress. Returns the updated records. */
export async function toggleClock(userId: string): Promise<ClockRecord[]> {
  await assertAtWorkplace();

  const records = await loadRecords(userId);
  const now = new Date().toISOString();
  const [latest, ...older] = records;
  const updated =
    latest && latest.clockOut === null
      ? [{ ...latest, clockOut: now }, ...older]
      : [{ clockIn: now, clockOut: null }, ...records];

  await AsyncStorage.setItem(storageKey(userId), JSON.stringify(updated));
  return updated;
}
