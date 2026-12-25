import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { User } from '../services/auth';
import { colors, spacing } from '../theme';
import { ShiftsScreen } from './ShiftsScreen';
import { StockScreen } from './StockScreen';

type Props = { user: User; onSignOut: () => void };

const TABS = [
  { name: 'Shifts', icon: '🕒' },
  { name: 'Stock', icon: '📦' },
] as const;

export function MainTabs({ user, onSignOut }: Props) {
  const insets = useSafeAreaInsets();
  const [active, setActive] = useState<'Shifts' | 'Stock'>('Shifts');

  // Both screens stay mounted, so switching tabs never loses what's on them.
  return (
    <View style={styles.screen}>
      <View style={active === 'Shifts' ? styles.screen : styles.hidden}>
        <ShiftsScreen user={user} onSignOut={onSignOut} />
      </View>
      <View style={active === 'Stock' ? styles.screen : styles.hidden}>
        <StockScreen user={user} />
      </View>

      <View
        style={[styles.bar, { paddingBottom: insets.bottom || spacing.sm }]}
        accessibilityRole="tablist"
      >
        {TABS.map(({ name, icon }) => {
          const selected = name === active;
          return (
            <Pressable
              key={name}
              testID={`tab-${name}`}
              onPress={() => setActive(name)}
              accessibilityRole="tab"
              accessibilityLabel={name}
              accessibilityState={{ selected }}
              style={styles.tab}
            >
              <Text style={[styles.icon, !selected && styles.iconInactive]}>
                {icon}
              </Text>
              <Text style={[styles.label, selected && styles.labelActive]}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  hidden: { display: 'none' },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  tab: { flex: 1, alignItems: 'center' },
  icon: { fontSize: 22 },
  iconInactive: { opacity: 0.45 },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 2,
  },
  labelActive: { color: colors.primary },
});
