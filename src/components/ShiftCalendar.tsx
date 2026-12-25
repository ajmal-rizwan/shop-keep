import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme';

type Props = {
  /** Minutes worked on each day, keyed by dayKey(). */
  minutesByDay: Record<string, number>;
  selectedDay: string;
  onSelectDay: (day: string) => void;
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Local calendar day, as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0'))
    .join('-');
}

/** Weeks of a month, Monday first. Days outside the month are null. */
export function monthWeeks(year: number, month: number): (Date | null)[][] {
  const blanks = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: Math.ceil((blanks + days) / 7) }, (_, week) =>
    WEEKDAYS.map((_name, weekday) => {
      const day = week * 7 + weekday - blanks + 1;
      return day < 1 || day > days ? null : new Date(year, month, day);
    }),
  );
}

function shortHours(minutes: number): string {
  return minutes < 60
    ? `${minutes}m`
    : `${Math.round((minutes / 60) * 10) / 10}h`;
}

export function ShiftCalendar({
  minutesByDay,
  selectedDay,
  onSelectDay,
}: Props) {
  const [month, setMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const today = dayKey(new Date());

  const moveMonth = (by: number) =>
    setMonth(m => new Date(m.getFullYear(), m.getMonth() + by, 1));

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable
          onPress={() => moveMonth(-1)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>
        <Text style={styles.month}>
          {month.toLocaleDateString([], { month: 'long', year: 'numeric' })}
        </Text>
        <Pressable
          onPress={() => moveMonth(1)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
      </View>

      <View style={styles.week}>
        {WEEKDAYS.map(name => (
          <Text key={name} style={styles.weekday}>
            {name}
          </Text>
        ))}
      </View>

      {monthWeeks(month.getFullYear(), month.getMonth()).map((week, index) => (
        <View key={index} style={styles.week}>
          {week.map((date, weekday) => {
            if (!date) return <View key={weekday} style={styles.day} />;
            const key = dayKey(date);
            const minutes = minutesByDay[key];
            const worked = minutes !== undefined;
            const selected = key === selectedDay;
            return (
              <Pressable
                key={weekday}
                testID={`day-${key}`}
                onPress={() => onSelectDay(key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${date.toDateString()}, ${
                  worked ? `worked ${shortHours(minutes)}` : 'no shifts'
                }`}
                style={[
                  styles.day,
                  worked && styles.dayWorked,
                  selected && styles.daySelected,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    key === today && styles.dayToday,
                    selected && styles.textSelected,
                  ]}
                >
                  {date.getDate()}
                </Text>
                <Text style={[styles.hours, selected && styles.textSelected]}>
                  {worked ? shortHours(minutes) : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  arrow: { paddingHorizontal: spacing.md },
  arrowText: { fontSize: 28, color: colors.primary },
  month: { fontSize: 16, fontWeight: '700', color: colors.text },
  week: { flexDirection: 'row' },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  day: {
    flex: 1,
    height: 46,
    margin: 1,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayWorked: { backgroundColor: colors.primaryLight },
  daySelected: { backgroundColor: colors.primary },
  dayText: { fontSize: 15, color: colors.text },
  dayToday: { fontWeight: '800', color: colors.primary },
  hours: { fontSize: 11, fontWeight: '600', color: colors.primary },
  textSelected: { color: colors.white },
});
