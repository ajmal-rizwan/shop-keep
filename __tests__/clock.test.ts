import AsyncStorage from '@react-native-async-storage/async-storage';
import Geolocation from '@react-native-community/geolocation';
import { workplace } from '../src/config/workplace';
import {
  finishedShifts,
  loadRecords,
  toggleClock,
} from '../src/services/clock';
import { distanceInMetres } from '../src/services/location';

const getCurrentPosition = Geolocation.getCurrentPosition as jest.Mock;

// One degree of latitude is about 111,195 m.
const standAt = (metresNorth: number, accuracy = 10) =>
  getCurrentPosition.mockImplementation(success =>
    success({
      coords: {
        latitude: workplace.latitude + metresNorth / 111195,
        longitude: workplace.longitude,
        accuracy,
      },
    }),
  );

beforeEach(() => AsyncStorage.clear());

test('measures distance', () => {
  const london = { latitude: 51.5074, longitude: -0.1278 };
  const paris = { latitude: 48.8566, longitude: 2.3522 };
  expect(distanceInMetres(london, london)).toBe(0);
  expect(distanceInMetres(london, paris) / 1000).toBeCloseTo(343.6, 0);
});

test('clocks in, then out, then starts a new shift', async () => {
  standAt(90);
  const [open] = await toggleClock('1');
  expect(open.clockOut).toBeNull();

  const closed = await toggleClock('1');
  expect(closed).toHaveLength(1);
  expect(closed[0]).toEqual({
    clockIn: open.clockIn,
    clockOut: expect.any(String),
  });

  expect(await toggleClock('1')).toHaveLength(2);
  expect(await loadRecords('1')).toHaveLength(2);
  expect(await loadRecords('2')).toEqual([]);
});

test('refuses to clock in away from the workplace', async () => {
  standAt(110);
  await expect(toggleClock('1')).rejects.toThrow("You're 110 m from");
  expect(await loadRecords('1')).toEqual([]);
});

test('refuses to clock out away from the workplace', async () => {
  standAt(0);
  await toggleClock('1');
  standAt(5000);
  await expect(toggleClock('1')).rejects.toThrow("You're 5.0 km from");
  expect((await loadRecords('1'))[0].clockOut).toBeNull();
});

test('refuses an imprecise location', async () => {
  standAt(0, 3000);
  await expect(toggleClock('1')).rejects.toThrow('not precise enough');
});

test('explains when location access is denied', async () => {
  getCurrentPosition.mockImplementation((_, fail) => fail({ code: 1 }));
  await expect(toggleClock('1')).rejects.toThrow('Location access is off');
});

test('rounds finished shifts to the nearest 15 minutes', () => {
  const at = (time: string) => `2026-12-25T${time}.000Z`;
  expect(
    finishedShifts([
      { clockIn: at('20:00:00'), clockOut: null },
      { clockIn: at('10:33:00'), clockOut: at('18:38:00') },
      { clockIn: at('09:07:29'), clockOut: at('10:07:30') },
    ]),
  ).toEqual([
    { clockIn: at('10:30:00'), clockOut: at('18:45:00') },
    { clockIn: at('09:00:00'), clockOut: at('10:15:00') },
  ]);
});
