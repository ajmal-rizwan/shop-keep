import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayKey, ShiftCalendar } from '../components/ShiftCalendar';
import { workplace } from '../config/workplace';
import { User } from '../services/auth';
import {
  ClockRecord,
  FinishedShift,
  finishedShifts,
  loadRecords,
  toggleClock,
} from '../services/clock';
import { exportShifts } from '../services/exportShifts';
import { LocationError } from '../services/location';
import { colors, radius, spacing } from '../theme';

type Props = { user: User; onSignOut: () => void };

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

function formatDuration(from: string, to: number): string {
  const minutes = Math.max(0, Math.floor((to - Date.parse(from)) / 60000));
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function ShiftRow({ clockIn, clockOut }: FinishedShift) {
  return (
    <View style={styles.row}>
      <View>
        <Text style={styles.rowTitle}>{formatDay(clockIn)}</Text>
        <Text style={styles.muted}>
          {formatTime(clockIn)} – {formatTime(clockOut)}
        </Text>
      </View>
      <Text style={styles.rowTitle}>
        {formatDuration(clockIn, Date.parse(clockOut))}
      </Text>
    </View>
  );
}

export function ShiftsScreen({ user, onSignOut }: Props) {
  const insets = useSafeAreaInsets();
  const [records, setRecords] = useState<ClockRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [now, setNow] = useState(Date.now());
  const [view, setView] = useState<'List' | 'Calendar'>('List');
  const [selectedDay, setSelectedDay] = useState(() => dayKey(new Date()));

  useEffect(() => {
    let active = true;
    loadRecords(user.id).then(
      loaded => active && setRecords(loaded),
      () =>
        active &&
        setError("We couldn't load your shifts. Close the app and try again."),
    );
    return () => {
      active = false;
    };
  }, [user.id]);

  const current = records?.[0]?.clockOut === null ? records[0] : null;
  const finished = finishedShifts(records ?? []);
  // An overnight shift counts towards the day it started.
  const startDay = (shift: FinishedShift) => dayKey(new Date(shift.clockIn));
  const minutesByDay: Record<string, number> = {};
  for (const shift of finished) {
    const day = startDay(shift);
    const ms = Date.parse(shift.clockOut) - Date.parse(shift.clockIn);
    minutesByDay[day] =
      (minutesByDay[day] ?? 0) + Math.max(0, Math.floor(ms / 60000));
  }
  const visible =
    view === 'List'
      ? finished
      : finished.filter(shift => startDay(shift) === selectedDay);
  const clockedIn = current !== null;

  // Keep the "time worked" label up to date.
  useEffect(() => {
    if (!clockedIn) return;
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [clockedIn]);

  const handleClock = async () => {
    // A ref, so a fast double tap can't clock in and straight out again.
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      setRecords(await toggleClock(user.id));
      setNow(Date.now());
    } catch (e) {
      setError(
        e instanceof LocationError
          ? e.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const handleExport = async () => {
    try {
      await exportShifts(user.name, finished);
    } catch {
      Alert.alert(
        'Export failed',
        "We couldn't export your shifts. Try again.",
      );
    }
  };

  const disabled = busy || records === null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.md,
        paddingBottom: spacing.lg,
        paddingHorizontal: spacing.lg,
      }}
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Shifts</Text>
          <Text style={styles.muted}>Hi, {user.name}</Text>
        </View>
        <Pressable
          onPress={onSignOut}
          disabled={busy}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={styles.link}>Sign out</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.status}>
          {current ? 'Clocked in' : 'Not clocked in'}
        </Text>
        <Text style={styles.muted}>
          {current
            ? `Since ${formatTime(current.clockIn)} · ${formatDuration(
                current.clockIn,
                now,
              )}`
            : `You need to be at ${workplace.name} to clock in.`}
        </Text>

        {error && (
          <View style={styles.error} accessibilityRole="alert">
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Pressable
          testID="clock-button"
          onPress={handleClock}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityState={{ disabled, busy }}
          style={({ pressed }) => [
            styles.button,
            current && styles.buttonOut,
            (pressed || disabled) && styles.buttonDimmed,
          ]}
        >
          {busy ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.buttonText}>
              {current ? 'Clock out' : 'Clock in'}
            </Text>
          )}
        </Pressable>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Past shifts</Text>
        {finished.length > 0 && (
          <Pressable
            onPress={handleExport}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.link}>Export to Excel</Text>
          </Pressable>
        )}
      </View>
      {finished.length === 0 ? (
        <Text style={styles.muted}>Your finished shifts will show here.</Text>
      ) : (
        <>
          <View style={styles.toggle}>
            {(['List', 'Calendar'] as const).map(option => (
              <Pressable
                key={option}
                testID={`view-${option}`}
                onPress={() => setView(option)}
                accessibilityRole="button"
                accessibilityState={{ selected: view === option }}
                style={[
                  styles.toggleOption,
                  view === option && styles.toggleActive,
                ]}
              >
                <Text
                  style={[
                    styles.toggleText,
                    view === option && styles.toggleTextActive,
                  ]}
                >
                  {option}
                </Text>
              </Pressable>
            ))}
          </View>

          {view === 'Calendar' && (
            <ShiftCalendar
              minutesByDay={minutesByDay}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
            />
          )}
          {visible.map((shift, index) => (
            // Rounding can give two shifts the same start, so use the index.
            <ShiftRow key={index} {...shift} />
          ))}
          {visible.length === 0 && (
            <Text style={styles.muted}>No finished shifts on this day.</Text>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  headerText: { flexShrink: 1 },
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  muted: { fontSize: 15, color: colors.textMuted, marginTop: spacing.xs },
  link: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  status: { fontSize: 22, fontWeight: '700', color: colors.text },
  error: {
    backgroundColor: colors.errorBackground,
    borderRadius: radius.md,
    padding: spacing.md - 4,
    marginTop: spacing.md,
  },
  errorText: { color: colors.error, fontSize: 14 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
    marginTop: spacing.lg,
  },
  buttonOut: { backgroundColor: colors.error },
  buttonDimmed: { opacity: 0.7 },
  buttonText: { color: colors.white, fontSize: 18, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  toggle: {
    flexDirection: 'row',
    backgroundColor: colors.border,
    borderRadius: radius.md,
    padding: 3,
    marginBottom: spacing.md,
  },
  toggleOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.md - 2,
  },
  toggleActive: { backgroundColor: colors.surface },
  toggleText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  toggleTextActive: { color: colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  rowTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
});
