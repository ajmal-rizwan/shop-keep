import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MainTabs } from '../src/screens/MainTabs';
import { loadStock } from '../src/services/stock';

const pens = {
  id: 'a',
  name: 'Blue pens',
  quantity: 5,
  unit: 'boxes',
  minimum: 4,
  barcode: '5000000000001',
};

let tree: ReactTestRenderer.ReactTestRenderer;

const render = (role: 'manager' | 'staff') =>
  act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, bottom: 0, left: 0, right: 0 },
        }}
      >
        <MainTabs
          user={{ id: '1', name: 'Sam', email: 's@x.co', role }}
          onSignOut={() => {}}
        />
      </SafeAreaProvider>,
    );
  });
const find = (testID: string) =>
  tree.root.findAll(n => n.props.testID === testID && n.props.onPress)[0];
const press = (testID: string) => act(async () => find(testID).props.onPress());
const type = (label: string, value: string) =>
  act(async () =>
    tree.root
      .findAll(n => n.props.label === label && n.props.onChangeText)[0]
      .props.onChangeText(value),
  );
const text = () => JSON.stringify(tree.toJSON());

beforeEach(() => AsyncStorage.clear());
afterEach(() => act(async () => tree.unmount()));

test('switches tabs', async () => {
  await render('manager');
  expect(find('tab-Shifts').props.accessibilityState.selected).toBe(true);
  await press('tab-Stock');
  expect(find('tab-Stock').props.accessibilityState.selected).toBe(true);
  expect(find('tab-Shifts').props.accessibilityState.selected).toBe(false);
});

const scan = (code: string) =>
  act(async () => {
    const camera = tree.root.findAll(
      n => n.props.testID === 'camera' && n.props.onReadCode,
    )[0];
    // The real camera reports the same code many times.
    camera.props.onReadCode({ nativeEvent: { codeStringValue: code } });
    camera.props.onReadCode({ nativeEvent: { codeStringValue: code } });
  });

test('a new barcode adds an item, and scanning it again edits it', async () => {
  await render('manager');
  await press('scan-item');
  await scan('012345678905');
  expect(text()).toContain('New item');
  await press('save-item');
  expect(text()).toContain('Enter a name.');
  expect(await loadStock()).toEqual([]);

  await type('Item name', 'A4 notebook');
  await type('Quantity', '20');
  await press('save-item');
  expect(await loadStock()).toMatchObject([
    { name: 'A4 notebook', quantity: 20, barcode: '0012345678905' },
  ]);

  // The same product, as an iPhone reports it.
  await press('scan-item');
  await scan('0012345678905');
  expect(text()).toContain('In stock');
  await type('Quantity', '35');
  await press('save-item');
  const saved = await loadStock();
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({ name: 'A4 notebook', quantity: 35 });
});

test('closing the form leaves the stock unchanged', async () => {
  await AsyncStorage.setItem('stock-items', JSON.stringify([pens]));
  await render('manager');
  await press('scan-item');
  await scan('5000000000001');
  await type('Quantity', '99');
  await press('close-form');
  expect(await loadStock()).toEqual([pens]);
});

test('adds an item without a barcode, and finds one by typed code', async () => {
  await render('manager');
  await press('scan-item');
  await press('skip-barcode');
  await type('Item name', 'Loose pencils');
  await type('Quantity', '50');
  await press('save-item');
  expect(await loadStock()).toMatchObject([{ name: 'Loose pencils' }]);

  await press('scan-item');
  await type('Or type the code', '777');
  await press('find-code');
  expect(text()).toContain('New item');
});

test('counts quick taps and shows low stock', async () => {
  await AsyncStorage.setItem('stock-items', JSON.stringify([pens]));
  await render('manager');
  expect(text()).not.toContain('"Low"');
  // Two taps before the screen updates must both count.
  const { onPress } = find('less-Blue pens').props;
  await act(async () => {
    onPress();
    onPress();
  });
  expect(text()).toContain('"Low"');
  expect(await loadStock()).toMatchObject([{ quantity: 3 }]);
});

test('staff can change counts but not add, rename or delete', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await AsyncStorage.setItem('stock-items', JSON.stringify([pens]));
  await render('staff');
  await press('scan-item');
  expect(find('skip-barcode')).toBeUndefined();
  await scan('999');
  expect(alert).toHaveBeenCalledTimes(1);
  expect(alert.mock.calls[0][0]).toBe('Not in stock');
  await act(async () => alert.mock.calls[0][2]![0].onPress!());

  await press('scan-item');
  await scan('5000000000001');
  expect(find('delete-item')).toBeUndefined();
  expect(text()).not.toContain('Item name');
  await type('Quantity', '6');
  await press('save-item');
  expect(await loadStock()).toEqual([{ ...pens, quantity: 6 }]);
});
