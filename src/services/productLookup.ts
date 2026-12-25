const TIMEOUT_MS = 6000;

async function getJson(url: string): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'StockApp/1.0' },
      signal: controller.signal,
    });
    return response.ok ? await response.json() : null;
  } catch {
    // Offline, too slow, or not JSON. The name can still be typed.
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Free and open, so it goes first.
async function fromOpenProductsFacts(barcode: string): Promise<unknown> {
  const data = await getJson(
    `https://world.openproductsfacts.org/api/v2/product/${barcode}.json?fields=product_name`,
  );
  return data?.product?.product_name;
}

// Free for 100 lookups a day and 6 a minute, so only used as a backup.
async function fromUpcItemDb(barcode: string): Promise<unknown> {
  const data = await getJson(
    `https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`,
  );
  return data?.items?.[0]?.title;
}

/** Product name for an international barcode, or null if nobody knows it. */
export async function lookupProductName(
  barcode: string,
): Promise<string | null> {
  // Skip QR codes and in-house labels: only EAN/UPC codes are international.
  if (!/^\d{8,14}$/.test(barcode)) return null;

  for (const source of [fromOpenProductsFacts, fromUpcItemDb]) {
    const name = await source(barcode);
    if (typeof name === 'string' && name.trim()) {
      return name.trim().replace(/\s+/g, ' ');
    }
  }
  return null;
}
