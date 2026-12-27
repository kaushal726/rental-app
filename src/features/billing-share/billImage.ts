/* Draws a bill as a picture: what is owed, month by month, and a QR code that opens the
 * payer's UPI app with the amount filled in. A picture, because that is what WhatsApp shares well. */
import qrcode from "qrcode-generator";

export interface BillPicture {
  months: { title: string; total: string; lines: [string, string][] }[];
  totalLabel: string;
  total: string;
  scanText: string;
  upiId: string;
  payLink: string;
}

const WIDTH = 1080;
const MARGIN = 72;
const INNER = WIDTH - MARGIN * 2;
const QR_SIZE = 560;
const TOP_PADDING = 64;
const MONTH_TITLE_HEIGHT = 84;
const LINE_HEIGHT = 60;
const MONTH_GAP = 36;
const TOTAL_HEIGHT = 190;
const FONT = 'system-ui, -apple-system, "Noto Sans Devanagari", sans-serif';
const INK = "#17202b";
const MUTED = "#667180";
const SOFT = "#eef0f3";

function monthHeight(month: BillPicture["months"][number]): number {
  return MONTH_TITLE_HEIGHT + month.lines.length * LINE_HEIGHT + MONTH_GAP;
}

function write(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, weight = 400, align: CanvasTextAlign = "left"): void {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y, INNER);
}

function drawQr(ctx: CanvasRenderingContext2D, link: string, left: number, top: number): void {
  const code = qrcode(0, "M");
  code.addData(link);
  code.make();
  const count = code.getModuleCount();
  // Whole pixels per module keeps the edges sharp, so scanners read it easily.
  const cell = Math.floor(QR_SIZE / count);
  const offset = left + Math.floor((QR_SIZE - cell * count) / 2);
  ctx.fillStyle = "#000000";
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) if (code.isDark(row, col)) ctx.fillRect(offset + col * cell, top + row * cell, cell, cell);
  }
}

export function paymentQr(link: string): string {
  const canvas = document.createElement("canvas");
  const margin = 64;
  canvas.width = canvas.height = QR_SIZE + 2 * margin;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawQr(ctx, link, margin, margin);
  return canvas.toDataURL();
}

export function drawBill(bill: BillPicture): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const monthsHeight = bill.months.reduce((sum, month) => sum + monthHeight(month), 0);
  canvas.width = WIDTH;
  canvas.height = TOP_PADDING + monthsHeight + TOTAL_HEIGHT + QR_SIZE + 240;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("canvas"));

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let y = TOP_PADDING;
  for (const month of bill.months) {
    write(ctx, month.title, MARGIN, y + 44, 42, INK, 700);
    write(ctx, month.total, WIDTH - MARGIN, y + 44, 42, INK, 700, "right");
    y += MONTH_TITLE_HEIGHT;
    for (const [label, value] of month.lines) {
      write(ctx, label, MARGIN, y + 30, 32, MUTED);
      write(ctx, value, WIDTH - MARGIN, y + 30, 32, MUTED, 400, "right");
      y += LINE_HEIGHT;
    }
    y += MONTH_GAP;
  }

  ctx.fillStyle = SOFT;
  ctx.fillRect(MARGIN, y, INNER, TOTAL_HEIGHT - 40);
  write(ctx, bill.totalLabel, MARGIN + 36, y + 92, 40, INK, 600);
  write(ctx, bill.total, WIDTH - MARGIN - 36, y + 100, 68, INK, 700, "right");
  y += TOTAL_HEIGHT;

  drawQr(ctx, bill.payLink, (WIDTH - QR_SIZE) / 2, y + 20);
  y += QR_SIZE + 80;
  write(ctx, bill.scanText, WIDTH / 2, y, 34, MUTED, 400, "center");
  write(ctx, bill.upiId, WIDTH / 2, y + 60, 40, INK, 700, "center");

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("canvas"))), "image/png"));
}
