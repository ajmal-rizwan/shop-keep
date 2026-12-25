import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { dayKey, monthWeeks } from '../src/components/ShiftCalendar';
import { ShiftsScreen } from '../src/screens/ShiftsScreen';

test('lays out months with Monday first', () => {
  // 1 Dec 2026 is a Tuesday; Feb 2027 starts on a Monday and fills 4 weeks.
  const december = monthWeeks(2026, 11);
  expect(december).toHaveLength(5);
  expect(december[0].map(d => d?.getDate())).toEqual([
    undefined,
    1,
    2,
    3,
    4,
    5,
    6,
  ]);
  expect(monthWeeks(2027, 1)).toHaveLength(4);
  expect(monthWeeks(2028, 1).flat().filter(Boolean)).toHaveLength(29);
});

test('switches to the calendar and shows the shifts for a tapped day', async () => {
  const now = new Date();
  // Mid-month days, so both are always in the month on screen.
  const at = (day: number, hour: number, minute = 0) =>
    new Date(now.getFullYear(), now.getMonth(), day, hour, minute);
  const shift = (from: Date, to: Date) => ({
    clockIn: from.toISOString(),
    clockOut: to.toISOString(),
  });
  await AsyncStorage.setItem(
    'clock-records:1',
    JSON.stringify([
      shift(at(12, 22), at(13, 6)), // overnight
      shift(at(10, 9), at(10, 13, 30)),
    ]),
  );

  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, bottom: 0, left: 0, right: 0 },
        }}
      >
        <ShiftsScreen
          user={{ id: '1', name: 'Sam', email: 's@x.co', role: 'staff' }}
          onSignOut={() => {}}
        />
      </SafeAreaProvider>,
    );
  });
  const text = () => JSON.stringify(tree.toJSON());
  const press = (testID: string) =>
    act(async () => {
      tree.root
        .findAll(n => n.props.testID === testID && n.props.onPress)[0]
        .props.onPress();
    });

  expect(text()).toContain('8h 0m');
  expect(text()).toContain('4h 30m');

  await press('view-Calendar');
  expect(text()).toContain('"8h"');
  expect(text()).toContain('"4.5h"');

  await press(`day-${dayKey(at(12, 0))}`);
  expect(text()).toContain('8h 0m');
  expect(text()).not.toContain('4h 30m');

  await press(`day-${dayKey(at(13, 0))}`);
  expect(text()).toContain('No finished shifts on this day.');
});
