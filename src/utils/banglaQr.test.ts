import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBanglaQrPayload, crc16Ccitt } from './banglaQr';

test('crc16Ccitt computes standard EMVCo CRC-16/CCITT-FALSE', () => {
  // Known standard test vector: "123456789" -> "29B1"
  assert.equal(crc16Ccitt('123456789'), '29B1');
  assert.equal(crc16Ccitt('000201').length, 4);
});

test('buildBanglaQrPayload generates valid dynamic EMVCo Bangla QR with exact amount and CRC', () => {
  const payload = buildBanglaQrPayload({
    merchantName: 'Abdullah Store',
    merchantId: '01712345678',
    merchantCity: 'Dhaka',
    acquirerCode: '00020101',
    mcc: '5411',
    amount: 345.5,
    orderId: 'ABD-9988',
  });

  // Dynamic point of initiation
  assert.ok(payload.startsWith('000201010212'), `Expected dynamic header, got ${payload.slice(0, 14)}`);
  // Currency 050 (BDT)
  assert.ok(payload.includes('5303050'));
  // Exact dynamic amount Tag 54
  assert.ok(payload.includes('5406345.50'));
  // Country BD
  assert.ok(payload.includes('5802BD'));
  // Order reference inside Tag 62
  assert.ok(payload.includes('62120108ABD-9988'));
  // Verify trailing CRC-16 matches
  const withoutCrc = payload.slice(0, -4);
  const crc = payload.slice(-4);
  assert.ok(withoutCrc.endsWith('6304'));
  assert.equal(crc, crc16Ccitt(withoutCrc));
});

test('buildBanglaQrPayload generates static QR when amount is omitted', () => {
  const payload = buildBanglaQrPayload({
    merchantName: 'আব্দুল্লাহ স্টোর',
    merchantId: '01700000000',
  });
  assert.ok(payload.startsWith('000201010211'));
  assert.ok(!payload.includes('540'));
  assert.equal(payload.slice(-4), crc16Ccitt(payload.slice(0, -4)));
});
