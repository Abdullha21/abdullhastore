import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { DueCustomer, PaymentMethod, StoreSettings } from '../types';
import { BRAND_LOGO_URL } from '../constants/brand';
import { buildBanglaQrPayload } from './banglaQr';
import {
  buildDueReceiptRows,
  formatShortDueDate,
  getCustomerDueTotals,
} from './duesMath';
import { triggerDownload } from './qrCanvas';

export interface DueReceiptParams {
  customer: DueCustomer;
  settings: StoreSettings;
  banglaQrMethod?: PaymentMethod;
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Draws a crisp, high-resolution Bengali Due Statement card onto a Canvas
 * including the Abdullah Store logo, itemized due/payment history with running balance,
 * and a real scannable EMVCo Bangla QR code carrying the exact remaining due amount.
 */
export async function renderDueReceiptCanvas(params: DueReceiptParams): Promise<HTMLCanvasElement> {
  const { customer, settings, banglaQrMethod } = params;
  const rows = buildDueReceiptRows(customer.entries ?? []).slice(-18); // crisp readable statement
  const totals = getCustomerDueTotals(customer.entries ?? []);

  const W = 820;
  const pad = 36;
  const headerH = 128;
  const infoH = 112;
  const kpiH = 98;
  const tableHeaderH = 40;
  const rowH = 38;
  const visibleRowsCount = Math.max(1, rows.length);
  const tableH = tableHeaderH + visibleRowsCount * rowH + 14;
  const qrSectionH = 260;
  const footerH = 44;
  const totalH = headerH + infoH + kpiH + tableH + qrSectionH + footerH + 36;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Ensure Bengali fonts are ready when supported
  try {
    await document.fonts.ready;
  } catch {
    // proceed with system Bengali font fallback
  }

  // Background + crisp black outer frame
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, totalH);
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, W - 5, totalH - 5);

  // Obsidian Black Top Header Band
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, 0, W, headerH);

  // Brand logo inside header
  const logoImg = await loadImageSafe(BRAND_LOGO_URL);
  if (logoImg) {
    ctx.save();
    ctx.fillStyle = '#000000';
    ctx.fillRect(pad, 24, 80, 80);
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, 24, 80, 80);
    ctx.drawImage(logoImg, pad + 3, 27, 74, 74);
    ctx.restore();
  }

  const textX = logoImg ? pad + 98 : pad;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.font = '800 32px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText(settings.storeName || 'আব্দুল্লাহ স্টোর', textX, 58);

  ctx.fillStyle = '#D4D4D4';
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  const badgeLeft = W - pad - 156;
  const maxSubtitleW = badgeLeft - textX - 20;
  ctx.fillText(`ফোন: ${settings.phone}`, textX, 82, maxSubtitleW);
  if (settings.address) {
    ctx.fillStyle = '#A3A3A3';
    ctx.font = '600 12px "Noto Sans Bengali", sans-serif';
    ctx.fillText(settings.address, textX, 102, maxSubtitleW);
  }

  // Right receipt badge
  ctx.fillStyle = '#F5B700';
  ctx.fillRect(W - pad - 156, 36, 156, 52);
  ctx.fillStyle = '#0A0A0A';
  ctx.textAlign = 'center';
  ctx.font = '800 20px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText('বাকি হিসাব কার্ড', W - pad - 78, 70);

  // Customer info strip
  let y = headerH + 18;
  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(pad, y, W - pad * 2, infoH - 12);
  ctx.strokeStyle = '#E5E5E5';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, y, W - pad * 2, infoH - 12);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#525252';
  ctx.font = '700 13px "Noto Sans Bengali", sans-serif';
  ctx.fillText('গ্রাহকের নাম', pad + 18, y + 28);
  ctx.fillStyle = '#0A0A0A';
  ctx.font = '800 22px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText(customer.name, pad + 18, y + 58, 380);

  ctx.fillStyle = '#404040';
  ctx.font = '700 15px "JetBrains Mono", "Noto Sans Bengali", monospace';
  ctx.fillText(`ফোন: ${customer.phone || '-'}`, pad + 18, y + 84);

  ctx.textAlign = 'right';
  const todayStr = formatShortDueDate(new Date().toISOString().slice(0, 10));
  ctx.fillStyle = '#525252';
  ctx.font = '700 13px "Noto Sans Bengali", sans-serif';
  ctx.fillText(`রসিদ তৈরির তারিখ: ${todayStr}`, W - pad - 18, y + 30);
  if (customer.address) {
    ctx.fillStyle = '#262626';
    ctx.font = '600 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText(`ঠিকানা: ${customer.address}`, W - pad - 18, y + 58, 300);
  }
  ctx.fillStyle = '#525252';
  ctx.font = '600 13px "Noto Sans Bengali", sans-serif';
  ctx.fillText(`মোট লেনদেন: ${(customer.entries ?? []).length}টি`, W - pad - 18, y + 84);

  // KPI Summary Boxes (3 equal columns)
  y += infoH + 4;
  const gap = 14;
  const boxW = (W - pad * 2 - gap * 2) / 3;
  const boxH = kpiH - 14;
  const kpis = [
    { label: 'মোট বাকি নিল', value: `৳${Math.round(totals.totalDue)}`, bg: '#FAFAFA', fg: '#0A0A0A', border: '#D4D4D8' },
    { label: 'মোট টাকা জমা দিল', value: `৳${Math.round(totals.totalPaid)}`, bg: '#FAFAFA', fg: '#0A0A0A', border: '#D4D4D8' },
    {
      label: totals.balance > 0 ? 'বর্তমান মোট বাকি' : 'হিসাব পরিশোধিত',
      value: `৳${Math.round(Math.max(0, totals.balance))}`,
      bg: '#0A0A0A',
      fg: '#FFFFFF',
      border: '#0A0A0A',
    },
  ];

  kpis.forEach((k, idx) => {
    const bx = pad + idx * (boxW + gap);
    ctx.fillStyle = k.bg;
    ctx.fillRect(bx, y, boxW, boxH);
    ctx.strokeStyle = k.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, y, boxW, boxH);

    ctx.textAlign = 'center';
    ctx.fillStyle = idx === 2 ? '#D4D4D4' : '#525252';
    ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText(k.label, bx + boxW / 2, y + 29);

    ctx.fillStyle = k.fg;
    ctx.font = '800 30px "JetBrains Mono", monospace';
    ctx.fillText(k.value, bx + boxW / 2, y + 66);
  });

  // Ledger History Table
  y += kpiH + 4;
  const tableW = W - pad * 2;
  const colDate = pad + 14;
  const colNote = pad + 128;
  const colType = pad + 440;
  const colAmt = pad + 590;
  const colBal = W - pad - 14;

  // Table header
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(pad, y, tableW, tableHeaderH);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 14px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('তারিখ', colDate, y + 26);
  ctx.fillText('বিবরণ / কেন নিল বা দিল', colNote, y + 26);
  ctx.textAlign = 'center';
  ctx.fillText('ধরন', colType, y + 26);
  ctx.textAlign = 'right';
  ctx.fillText('টাকা', colAmt, y + 26);
  ctx.fillText('ব্যালেন্স', colBal, y + 26);

  y += tableHeaderH;
  if (rows.length === 0) {
    ctx.fillStyle = '#FAFAFA';
    ctx.fillRect(pad, y, tableW, rowH);
    ctx.fillStyle = '#525252';
    ctx.textAlign = 'center';
    ctx.font = '600 14px "Noto Sans Bengali", sans-serif';
    ctx.fillText('এখনো কোনো লেনদেন যুক্ত হয়নি', W / 2, y + 24);
    y += rowH;
  } else {
    rows.forEach((row, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8F8F8';
      ctx.fillRect(pad, y, tableW, rowH);
      ctx.strokeStyle = '#E5E5E5';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad, y + rowH);
      ctx.lineTo(W - pad, y + rowH);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#262626';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(formatShortDueDate(row.date), colDate, y + 24);

      ctx.fillStyle = '#0A0A0A';
      ctx.font = '700 13px "Noto Sans Bengali", sans-serif';
      const noteText = row.note?.trim() || (row.type === 'due' ? 'বাকি পণ্য' : 'টাকা পরিশোধ');
      ctx.fillText(noteText.slice(0, 32), colNote, y + 24, 250);

      ctx.textAlign = 'center';
      ctx.fillStyle = row.type === 'due' ? '#B91C1C' : '#0A0A0A';
      ctx.font = '800 12px "Noto Sans Bengali", sans-serif';
      ctx.fillText(row.type === 'due' ? 'বাকি নিল' : 'টাকা দিল', colType, y + 24);

      ctx.textAlign = 'right';
      ctx.fillStyle = row.type === 'due' ? '#B91C1C' : '#0A0A0A';
      ctx.font = '800 14px "JetBrains Mono", monospace';
      ctx.fillText(
        `${row.type === 'due' ? '+' : '-'}৳${Math.round(row.amount)}`,
        colAmt,
        y + 24,
      );

      ctx.fillStyle = '#0A0A0A';
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(`৳${Math.round(row.runningBalance)}`, colBal, y + 24);
      y += rowH;
    });
  }

  // Bangla QR Payment Section
  y += 22;
  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(pad, y, tableW, qrSectionH - 18);
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(pad, y, tableW, qrSectionH - 18);

  const merchantId =
    banglaQrMethod?.qrMerchantId || banglaQrMethod?.accountNumber || settings.phone || '01700000000';
  const merchantCity = banglaQrMethod?.qrMerchantCity || 'Dhaka';
  const acquirerCode = banglaQrMethod?.qrAcquirerCode || '00020101';
  const mcc = banglaQrMethod?.qrMcc || '5411';
  const qrAmount = totals.balance > 0 ? Math.round(totals.balance) : undefined;

  const qrPayload = buildBanglaQrPayload({
    merchantName: banglaQrMethod?.accountName || settings.storeNameEn || 'Abdullah Store',
    merchantId,
    merchantCity,
    acquirerCode,
    mcc,
    amount: qrAmount,
    orderId: `DUE-${customer.id.slice(-6).toUpperCase()}`,
  });

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, qrPayload, {
    width: 196,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#0A0A0A', light: '#FFFFFF' },
  });

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(pad + 22, y + 22, 200, 200);
  ctx.strokeStyle = '#D4D4D8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad + 22, y + 22, 200, 200);
  ctx.drawImage(qrCanvas, pad + 24, y + 24, 196, 196);

  const rx = pad + 248;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0A0A0A';
  ctx.font = '800 24px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText('বাংলা QR দিয়ে বাকি পরিশোধ করুন', rx, y + 60);

  ctx.fillStyle = '#262626';
  ctx.font = '700 15px "Noto Sans Bengali", sans-serif';
  ctx.fillText(
    qrAmount
      ? `স্ক্যান করলেই সঠিক বাকি টাকা (৳${qrAmount}) অটোমেটিক বসে যাবে।`
      : 'কোনো বাকি নেই — ধন্যবাদ! যেকোনো ব্যাংক/বিকাশ/নগদ থেকে স্ক্যানযোগ্য।',
    rx,
    y + 92,
    W - rx - pad - 18,
  );

  ctx.fillStyle = '#0A0A0A';
  ctx.font = '800 17px "JetBrains Mono", monospace';
  ctx.fillText(`মার্চেন্ট আইডি: ${merchantId}`, rx, y + 132);

  ctx.fillStyle = '#404040';
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  ctx.fillText(`দোকানের নম্বর: ${settings.phone}  ·  ${merchantCity}`, rx, y + 162);

  ctx.fillStyle = '#525252';
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText(`EMVCo Bangla QR · MCC ${mcc} · Ref: DUE-${customer.id.slice(-6).toUpperCase()}`, rx, y + 190);

  if (customer.notes?.trim()) {
    ctx.fillStyle = '#525252';
    ctx.font = '600 13px "Noto Sans Bengali", sans-serif';
    ctx.fillText(`নোট: ${customer.notes.trim().slice(0, 56)}`, rx, y + 216);
  }

  // Footer
  ctx.fillStyle = '#525252';
  ctx.textAlign = 'center';
  ctx.font = '700 13px "Noto Sans Bengali", sans-serif';
  ctx.fillText(
    `ধন্যবাদ! — ${settings.storeName} (${settings.storeNameEn})`,
    W / 2,
    totalH - 18,
  );

  return canvas;
}

function safeFileSlug(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff]+/gi, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'customer';
}

export async function downloadDuePng(params: DueReceiptParams): Promise<string> {
  const canvas = await renderDueReceiptCanvas(params);
  const dataUrl = canvas.toDataURL('image/png');
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(dataUrl, `baki-${safeFileSlug(params.customer.name)}-${dateTag}.png`);
  return dataUrl;
}

export async function downloadDuePdf(params: DueReceiptParams): Promise<void> {
  const canvas = await renderDueReceiptCanvas(params);
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const dateTag = new Date().toISOString().slice(0, 10);

  // Create A4 PDF with exact aspect ratio so Bengali glyphs & Bangla QR stay razor-sharp
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 24;
  const maxW = pageW - margin * 2;
  const maxH = pageH - margin * 2;
  const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
  const drawW = canvas.width * ratio;
  const drawH = canvas.height * ratio;
  const x = (pageW - drawW) / 2;
  const y = margin;

  pdf.addImage(dataUrl, 'PNG', x, y, drawW, drawH, undefined, 'FAST');
  pdf.save(`baki-${safeFileSlug(params.customer.name)}-${dateTag}.pdf`);
}
