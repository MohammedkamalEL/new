import { createHmac, randomBytes } from "node:crypto";
import QRCode from "qrcode";

const SECRET = process.env.RECEIPT_SECRET ?? "dev-only-secret";
export const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

export const newReceiptNo = () => `RCP-${randomBytes(4).toString("hex").toUpperCase()}`;

/** توقيع الإيصال: يربط رقمه بالمخالفة والمبلغ ووقت الدفع */
export function signReceipt(p: { receiptNo: string; ref: string; amount: number; paidAt: Date }) {
  return createHmac("sha256", SECRET)
    .update(`${p.receiptNo}|${p.ref}|${p.amount}|${p.paidAt.toISOString()}`)
    .digest("hex");
}

export const verifyUrl = (receiptNo: string) => `${APP_URL}/verify?receipt=${receiptNo}`;

export const qrSvg = (text: string) =>
  QRCode.toString(text, { type: "svg", margin: 1, width: 176 });
