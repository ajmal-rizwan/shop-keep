import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { lookupProductName } from '../services/productLookup';
import { StockItem } from '../services/stock';
import { colors, radius, spacing } from '../theme';
import { TextField } from './TextField';

export type StockValues = Omit<StockItem, 'id' | 'barcode'>;

type Props = {
  /** The item being edited, or undefined when adding a new one. */
  item?: StockItem;
  barcode?: string;
  /** Staff can only change the quantity. */
  quantityOnly: boolean;
  onSave: (values: StockValues) => void;
  onDelete?: () => void;
  onClose: () => void;
};

/** Returns null unless the text is a number of zero or more. */
function parseAmount(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() && Number.isFinite(value) && value >= 0 ? value : null;
}

export function StockItemForm({
  item,
  barcode,
  quantityOnly,
  onSave,
  onDelete,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(item?.name ?? '');
  const [unit, setUnit] = useState(item?.unit ?? '');
  const [quantity, setQuantity] = useState(item ? String(item.quantity) : '');
  const [minimum, setMinimum] = useState(item ? String(item.minimum) : '');
  const [submitted, setSubmitted] = useState(false);
  const isNew = !item;
  const [lookup, setLookup] = useState<
    'searching' | 'found' | 'missing' | null
  >(isNew && barcode ? 'searching' : null);

  useEffect(() => {
    if (!isNew || !barcode) return;
    let active = true;
    lookupProductName(barcode).then(found => {
      if (!active) return;
      setLookup(found ? 'found' : 'missing');
      // Never replace a name that was typed while searching.
      if (found) setName(current => current || found);
    });
    return () => {
      active = false;
    };
  }, [isNew, barcode]);

  const quantityValue = parseAmount(quantity);
  const minimumValue = parseAmount(minimum || '0');
  const amountError = (value: number | null) =>
    submitted && value === null ? 'Enter a number, 0 or more.' : undefined;

  const handleSave = () => {
    setSubmitted(true);
    if (!name.trim() || quantityValue === null || minimumValue === null) return;
    onSave({
      name: name.trim(),
      unit: unit.trim(),
      quantity: quantityValue,
      minimum: minimumValue,
    });
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        padding: spacing.lg,
        paddingTop: insets.top + spacing.md,
        paddingBottom: insets.bottom + spacing.lg,
      }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.header}>
        <Text style={styles.title}>{item ? 'In stock' : 'New item'}</Text>
        <Pressable
          testID="close-form"
          onPress={onClose}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={styles.close}>Close</Text>
        </Pressable>
      </View>

      {item && (
        <Text style={styles.summary}>
          {item.name}: {item.quantity} {item.unit}
        </Text>
      )}
      {barcode && <Text style={styles.barcode}>Barcode {barcode}</Text>}

      {lookup && (
        <Text style={styles.lookup}>
          {lookup === 'searching' && 'Looking up the product name…'}
          {lookup === 'found' && 'Name found online. Check it before saving.'}
          {lookup === 'missing' && 'No name found online. Please type it.'}
        </Text>
      )}

      {!quantityOnly && (
        <TextField
          label="Item name"
          placeholder="A4 notebook"
          value={name}
          onChangeText={setName}
          error={submitted && !name.trim() ? 'Enter a name.' : undefined}
        />
      )}
      <TextField
        label="Quantity"
        placeholder="20"
        value={quantity}
        onChangeText={setQuantity}
        keyboardType="decimal-pad"
        error={amountError(quantityValue)}
      />
      {!quantityOnly && (
        <>
          <TextField
            label="Unit (optional)"
            placeholder="packs, boxes, reams"
            value={unit}
            onChangeText={setUnit}
            autoCapitalize="none"
          />
          <TextField
            label="Show as low when below (optional)"
            placeholder="5"
            value={minimum}
            onChangeText={setMinimum}
            keyboardType="decimal-pad"
            error={amountError(minimumValue)}
          />
        </>
      )}

      <Pressable
        testID="save-item"
        onPress={handleSave}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.buttonText}>
          {item ? 'Save changes' : 'Add item'}
        </Text>
      </Pressable>
      {onDelete && (
        <Pressable
          testID="delete-item"
          onPress={onDelete}
          accessibilityRole="button"
          style={styles.delete}
        >
          <Text style={styles.deleteText}>Delete item</Text>
        </Pressable>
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
    marginBottom: spacing.md,
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  close: { fontSize: 16, fontWeight: '600', color: colors.primary },
  summary: { fontSize: 18, fontWeight: '600', color: colors.text },
  barcode: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  lookup: { fontSize: 14, color: colors.primary, marginBottom: spacing.md },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    marginTop: spacing.sm,
  },
  pressed: { backgroundColor: colors.primaryPressed },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  delete: { alignItems: 'center', paddingVertical: spacing.lg },
  deleteText: { color: colors.error, fontSize: 15, fontWeight: '600' },
});
