import QRCode from 'qrcode';
import { buildBanglaQrPayload } from './banglaQr';

export interface BanglaQrCardParams {
  storeName: string;
  accountNumber: string;
  merchantCity?: string;
  acquirerCode?: string;
  mcc?: string;
  amount?: number;
  orderId?: string;
}

/**
 * Generates a real, standards-compliant scannable EMVCo / Bangla QR PNG data URL
 * rendered in crisp high-contrast Black & White so customers can scan directly
 * from any Bangla QR / Banking app or download it with the exact order amount embedded.
 */
export async function drawBanglaQrDataUrl(params: BanglaQrCardParams): Promise<{
  dataUrl: string;
  payload: string;
}> {
  const payload = buildBanglaQrPayload({
    merchantName: params.storeName || 'Abdullah Store',
    merchantId: params.accountNumber || '01700000000',
    merchantCity: params.merchantCity || 'Dhaka',
    acquirerCode: params.acquirerCode || '00020101',
    mcc: params.mcc || '5411',
    amount: params.amount,
    orderId: params.orderId,
  });

  const width = 460;
  const headerH = 82;
  const qrBoxSize = 320;
  const qrPadding = 32;
  const footerH = 104;
  const totalH = headerH + qrBoxSize + qrPadding * 2 + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: '', payload };

  // Crisp pure white background with thin black border
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, totalH);
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, width - 4, totalH - 4);

  // Obsidian black header band
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, 0, width, headerH);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '800 28px "Anek Bangla", "Noto Sans Bengali", sans-serif';
  ctx.fillText('বাংলা QR পেমেন্ট', width / 2, 38);

  ctx.fillStyle = '#D4D4D4';
  ctx.font = '700 15px "Noto Sans Bengali", sans-serif';
  ctx.fillText(params.storeName || 'আব্দুল্লাহ স্টোর', width / 2, 64);

  // Render real scannable QR code onto a temp canvas
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, payload, {
    width: qrBoxSize,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0A0A0A',
      light: '#FFFFFF',
    },
  });

  const qrX = (width - qrBoxSize) / 2;
  const qrY = headerH + qrPadding;

  // Sharp hairline frame around QR code
  ctx.strokeStyle = '#E5E5E5';
  ctx.lineWidth = 2;
  ctx.strokeRect(qrX - 10, qrY - 10, qrBoxSize + 20, qrBoxSize + 20);
  ctx.drawImage(qrCanvas, qrX, qrY, qrBoxSize, qrBoxSize);

  // Divider above footer
  const footerTop = headerH + qrBoxSize + qrPadding * 2;
  ctx.fillStyle = '#E5E5E5';
  ctx.fillRect(28, footerTop, width - 56, 2);

  // Dynamic amount readout
  ctx.fillStyle = '#0A0A0A';
  ctx.font = '800 30px "JetBrains Mono", monospace';
  const amountLine =
    typeof params.amount === 'number' && params.amount > 0
      ? `৳${Math.round(params.amount)}`
      : params.accountNumber || 'STATIC QR';
  ctx.fillText(amountLine, width / 2, footerTop + 42);

  ctx.fillStyle = '#262626';
  ctx.font = '700 14px "Noto Sans Bengali", sans-serif';
  const line2 = params.orderId
    ? `অর্ডার: ${params.orderId} · আইডি: ${params.accountNumber || 'N/A'}`
    : `মার্চেন্ট আইডি: ${params.accountNumber || 'N/A'}`;
  ctx.fillText(line2, width / 2, footerTop + 70);

  ctx.fillStyle = '#525252';
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText(
    `EMVCo BD · ${params.merchantCity || 'Dhaka'} · MCC ${params.mcc || '5411'}`,
    width / 2,
    footerTop + 92,
  );

  return { dataUrl: canvas.toDataURL('image/png'), payload };
}

export function triggerDownload(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
