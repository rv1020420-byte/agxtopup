const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatBDT(amount: number): string {
  const rounded = Math.max(0, Math.round(amount));
  const formatted = rounded.toLocaleString('en-US');
  return `৳${toBnDigits(formatted)}`;
}

export function formatDateTimeBn(ts: number): string {
  const date = new Date(ts);
  try {
    return date.toLocaleString('bn-BD', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return date.toLocaleString();
  }
}

export function formatRelativeTimeBn(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'এইমাত্র';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${toBnDigits(diffMin)} মিনিট আগে`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${toBnDigits(diffHour)} ঘণ্টা আগে`;
  const diffDay = Math.floor(diffHour / 24);
  return `${toBnDigits(diffDay)} দিন আগে`;
}

export function maskCustomerName(name: string): string {
  const clean = (name || 'User').trim();
  if (clean.length <= 2) return `${clean.charAt(0)}***`;
  return `${clean.slice(0, 2)}***`;
}

export function isValidTrxId(value: string): boolean {
  return /^[A-Z0-9]{8,14}$/.test(value.trim());
}

export function isValidPlayerUid(value: string): boolean {
  return /^\d{8,12}$/.test(value.trim());
}

export function isValidBdPhone(value: string): boolean {
  return /^01[3-9]\d{8}$/.test(value.trim());
}

export function calcDiscountPercent(price: number, oldPrice?: number): number {
  if (!oldPrice || oldPrice <= price) return 0;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

/** 6-hour rolling flash sale countdown */
export function getFlashSaleRemaining(nowMs = Date.now()): {
  hours: string;
  minutes: string;
  seconds: string;
} {
  const sixHoursMs = 6 * 60 * 60 * 1000;
  const elapsed = nowMs % sixHoursMs;
  const remaining = Math.max(0, sixHoursMs - elapsed);
  const totalSec = Math.floor(remaining / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return {
    hours: toBnDigits(String(h).padStart(2, '0')),
    minutes: toBnDigits(String(m).padStart(2, '0')),
    seconds: toBnDigits(String(s).padStart(2, '0')),
  };
}

export function buildPriceMap(products: Array<{ packages: Array<{ id: string; price: number }> }>): Record<string, number> {
  const map: Record<string, number> = {};
  for (const product of products) {
    for (const pkg of product.packages) {
      map[pkg.id] = pkg.price;
    }
  }
  return map;
}

export function isToday(ts: number): boolean {
  const d = new Date(ts);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}
