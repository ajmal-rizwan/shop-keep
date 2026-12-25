import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarcodeScanner } from '../components/BarcodeScanner';
import { StockItemForm } from '../components/StockItemForm';
import { User } from '../services/auth';
import {
  loadStock,
  normaliseBarcode,
  saveStock,
  StockItem,
} from '../services/stock';
import { colors, radius, spacing } from '../theme';

// Room to scroll the last item clear of the floating button.
const LIST_BOTTOM_SPACE = 100;

type Props = { user: User };

/** What is open on top of the list. */
type Sheet =
  | { type: 'scan' }
  | { type: 'form'; item?: StockItem; barcode?: string };

export function StockScreen({ user }: Props) {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<StockItem[] | null>(null);
  // Always the latest items, so fast taps on + and − all count.
  const latest = useRef<StockItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const isManager = user.role === 'manager';

  useEffect(() => {
    let active = true;
    loadStock().then(
      loaded => {
        if (!active) return;
        latest.current = loaded;
        setItems(loaded);
      },
      () =>
        active &&
        setError("We couldn't load your stock. Close the app and try again."),
    );
    return () => {
      active = false;
    };
  }, []);

  const update = (change: (current: StockItem[]) => StockItem[]) => {
    latest.current = change(latest.current);
    setItems(latest.current);
    saveStock(latest.current).then(
      () => setError(null),
      () => setError("We couldn't save your last change. Please try again."),
    );
  };

  const changeQuantity = (id: string, by: number) =>
    update(current =>
      current.map(item =>
        item.id === id
          ? {
              ...item,
              // Rounded, so 0.3 - 0.1 doesn't show as 0.19999999999999998.
              quantity: Math.max(
                0,
                Math.round((item.quantity + by) * 100) / 100,
              ),
            }
          : item,
      ),
    );

  const confirmDelete = (item: StockItem) =>
    Alert.alert(`Delete ${item.name}?`, "This can't be undone.", [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          update(current => current.filter(({ id }) => id !== item.id));
          setSheet(null);
        },
      },
    ]);

  const handleCode = (code: string) => {
    const barcode = normaliseBarcode(code);
    const item = latest.current.find(i => i.barcode === barcode);
    if (item || isManager) {
      setSheet({ type: 'form', item, barcode });
    } else {
      Alert.alert(
        'Not in stock',
        `Ask your manager to add this item. Barcode ${barcode}`,
        [{ text: 'OK', onPress: () => setSheet(null) }],
      );
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.md,
          paddingBottom: LIST_BOTTOM_SPACE,
          paddingHorizontal: spacing.lg,
        }}
      >
        <Text style={styles.title}>Stock</Text>

        {error && (
          <View style={styles.error} accessibilityRole="alert">
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {items?.length === 0 && (
          <Text style={styles.muted}>
            {isManager
              ? 'No stationery yet. Tap Add item to scan your first product.'
              : 'No stationery yet. Your manager can add items.'}
          </Text>
        )}

        {items?.map(item => (
          <View key={item.id} style={styles.row}>
            <Pressable
              testID={`edit-${item.name}`}
              onPress={() =>
                setSheet({ type: 'form', item, barcode: item.barcode })
              }
              accessibilityRole="button"
              accessibilityLabel={`Edit ${item.name}`}
              style={styles.rowText}
            >
              <Text style={styles.name}>{item.name}</Text>
              {item.quantity < item.minimum && (
                <Text style={styles.low}>Low</Text>
              )}
              <Text style={styles.edit}>Edit</Text>
            </Pressable>
            <Pressable
              testID={`less-${item.name}`}
              onPress={() => changeQuantity(item.id, -1)}
              disabled={item.quantity === 0}
              accessibilityRole="button"
              accessibilityLabel={`One less ${item.name}`}
              style={[styles.step, item.quantity === 0 && styles.dimmed]}
            >
              <Text style={styles.stepText}>−</Text>
            </Pressable>
            <View style={styles.amount}>
              <Text style={styles.quantity}>{item.quantity}</Text>
              {!!item.unit && <Text style={styles.unit}>{item.unit}</Text>}
            </View>
            <Pressable
              testID={`more-${item.name}`}
              onPress={() => changeQuantity(item.id, 1)}
              accessibilityRole="button"
              accessibilityLabel={`One more ${item.name}`}
              style={styles.step}
            >
              <Text style={styles.stepText}>+</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>

      {items && (
        <Pressable
          testID="scan-item"
          onPress={() => setSheet({ type: 'scan' })}
          accessibilityRole="button"
          style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        >
          <Text style={styles.fabText}>
            {isManager ? '+ Add item' : 'Scan item'}
          </Text>
        </Pressable>
      )}

      <Modal
        visible={sheet !== null}
        animationType="slide"
        onRequestClose={() => setSheet(null)}
      >
        {sheet?.type === 'scan' && (
          <BarcodeScanner
            onCode={handleCode}
            onSkip={isManager ? () => setSheet({ type: 'form' }) : undefined}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet?.type === 'form' && (
          <StockItemForm
            item={sheet.item}
            barcode={sheet.barcode}
            quantityOnly={!isManager}
            onSave={values => {
              const { item, barcode } = sheet;
              update(current =>
                item
                  ? current.map(i =>
                      i.id === item.id ? { ...i, ...values } : i,
                    )
                  : [
                      ...current,
                      {
                        ...values,
                        barcode,
                        id: `${Date.now()}-${Math.random()}`,
                      },
                    ],
              );
              setSheet(null);
            }}
            onDelete={
              sheet.item && isManager
                ? () => confirmDelete(sheet.item!)
                : undefined
            }
            onClose={() => setSheet(null)}
          />
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  muted: { fontSize: 15, color: colors.textMuted },
  error: {
    backgroundColor: colors.errorBackground,
    borderRadius: radius.md,
    padding: spacing.md - 4,
    marginBottom: spacing.md,
  },
  errorText: { color: colors.error, fontSize: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  rowText: { flex: 1, alignItems: 'flex-start', marginRight: spacing.sm },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  low: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.error,
    backgroundColor: colors.errorBackground,
    borderRadius: 6,
    overflow: 'hidden',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    marginTop: spacing.xs,
  },
  edit: { fontSize: 13, color: colors.primary, marginTop: spacing.xs },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: 28,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  fabPressed: { backgroundColor: colors.primaryPressed },
  fabText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  step: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: { opacity: 0.4 },
  stepText: { fontSize: 24, fontWeight: '600', color: colors.primary },
  amount: { minWidth: 64, alignItems: 'center' },
  quantity: { fontSize: 18, fontWeight: '700', color: colors.text },
  unit: { fontSize: 12, color: colors.textMuted },
});
