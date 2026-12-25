import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StockItemForm } from '../src/components/StockItemForm';
import { lookupProductName } from '../src/services/productLookup';

const fetchMock = globalThis.fetch as unknown as jest.Mock;
const ok = (body: unknown) => ({ ok: true, json: async () => body });
const facts = (name: string) => ok({ product: { product_name: name } });

beforeEach(() => fetchMock.mockReset());

test('uses the open database first', async () => {
  fetchMock.mockResolvedValueOnce(facts(' Stabilo Boss  original '));
  expect(await lookupProductName('4006381333672')).toBe(
    'Stabilo Boss original',
  );
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('falls back to the second database, then gives up quietly', async () => {
  fetchMock
    .mockResolvedValueOnce({ ok: false })
    .mockResolvedValueOnce(ok({ items: [{ title: 'BIC Cristal' }] }));
  expect(await lookupProductName('0070330101265')).toBe('BIC Cristal');

  fetchMock.mockRejectedValue(new Error('offline'));
  expect(await lookupProductName('0070330101265')).toBeNull();
});

test('does not look up codes that are not international', async () => {
  expect(await lookupProductName('SHELF-12')).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

describe('new item form', () => {
  let tree: ReactTestRenderer.ReactTestRenderer;
  let answer: (response: unknown) => void;
  const nameField = () =>
    tree.root.findAll(
      n => n.props.label === 'Item name' && n.props.onChangeText,
    )[0].props;

  beforeEach(async () => {
    fetchMock.mockReturnValueOnce(
      new Promise(resolve => {
        answer = resolve;
      }),
    );
    await act(async () => {
      tree = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, bottom: 0, left: 0, right: 0 },
          }}
        >
          <StockItemForm
            barcode="4006381333672"
            quantityOnly={false}
            onSave={() => {}}
            onClose={() => {}}
          />
        </SafeAreaProvider>,
      );
    });
  });
  afterEach(() => act(async () => tree.unmount()));

  test('fills in the name', async () => {
    expect(JSON.stringify(tree.toJSON())).toContain('Looking up');
    await act(async () => answer(facts('Stabilo Boss')));
    expect(nameField().value).toBe('Stabilo Boss');
  });

  test('keeps a name typed while searching', async () => {
    await act(async () => nameField().onChangeText('Highlighter'));
    await act(async () => answer(facts('Stabilo Boss')));
    expect(nameField().value).toBe('Highlighter');
  });
});
