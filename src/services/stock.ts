import AsyncStorage from '@react-native-async-storage/async-storage';

export type StockItem = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  /** The item shows as low when the quantity is below this. */
  minimum: number;
  /** Missing for items added without a barcode. */
  barcode?: string;
};

/** iPhones read a 12-digit UPC code as 13 digits with a leading 0. Match both. */
export function normaliseBarcode(code: string): string {
  const trimmed = code.trim();
  return /^\d{12}$/.test(trimmed) ? `0${trimmed}` : trimmed;
}

// Stored on this phone only, until a backend exists.
const STORAGE_KEY = 'stock-items';

export async function loadStock(): Promise<StockItem[]> {
  const json = await AsyncStorage.getItem(STORAGE_KEY);
  return json ? JSON.parse(json) : [];
}

export async function saveStock(items: StockItem[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}
