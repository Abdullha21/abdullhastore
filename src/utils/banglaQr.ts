/**
 * Pure EMVCo / Bangla QR payload builder (ISO/IEC 18004 + CRC-16/CCITT-FALSE).
 * Automatically embeds the exact BDT order total (Tag 54) and Order Reference (Tag 62)
 * without needing any uploaded QR image link.
 */

function tlv(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function sanitizeAscii(input: string, maxLen: number, fallback: string): string {
  const cleaned = input
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

/** Standard EMVCo CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) */
export function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export interface BanglaQrPayloadInput {
  merchantName: string;
  merchantId: string;
  merchantCity?: string;
  acquirerCode?: string;
  mcc?: string;
  amount?: number;
  orderId?: string;
}

/**
 * Generates an EMVCo Merchant-Presented QR string tailored for Bangladesh (Currency 050 = BDT, Country = BD).
 */
export function buildBanglaQrPayload(input: BanglaQrPayloadInput): string {
  const name = sanitizeAscii(input.merchantName, 25, 'Abdullah Store');
  const city = sanitizeAscii(input.merchantCity || 'Dhaka', 15, 'Dhaka');
  const merchantId = sanitizeAscii(input.merchantId, 32, '01700000000');
  const mcc = /^\d{4}$/.test((input.mcc || '').trim()) ? input.mcc!.trim() : '5411';
  const acquirer = sanitizeAscii(input.acquirerCode || 'bd.com.banglaqr', 32, 'bd.com.banglaqr');

  // Dynamic QR (12) when amount is set, Static (11) otherwise
  const hasAmount = typeof input.amount === 'number' && Number.isFinite(input.amount) && input.amount > 0;
  const pointOfInit = hasAmount ? '12' : '11';

  // Tag 26: Merchant Account Information (GUI + Merchant ID)
  const merchantAccountInfo = tlv('00', acquirer) + tlv('01', merchantId);

  let raw = '';
  raw += tlv('00', '01'); // Payload Format Indicator
  raw += tlv('01', pointOfInit);
  raw += tlv('26', merchantAccountInfo);
  raw += tlv('52', mcc); // Merchant Category Code (5411 = Grocery/Supermarket)
  raw += tlv('53', '050'); // ISO 4217 BDT currency code
  if (hasAmount) {
    raw += tlv('54', input.amount!.toFixed(2));
  }
  raw += tlv('58', 'BD'); // Country Code
  raw += tlv('59', name);
  raw += tlv('60', city);

  // Tag 62: Additional Data (Bill/Order Reference)
  if (input.orderId?.trim()) {
    const orderRef = sanitizeAscii(input.orderId, 25, 'ORDER');
    raw += tlv('62', tlv('01', orderRef));
  }

  // Append Tag 63 placeholder + calculate CRC-16
  const withCrcPrefix = `${raw}6304`;
  return `${withCrcPrefix}${crc16Ccitt(withCrcPrefix)}`;
}
