
import { test } from "node:test";
import assert from "node:assert/strict";

import { formatRef, parseRef, normalizePlate, formatMoney } from "../src/lib/format";
import { newReceiptNo, signReceipt, verifyUrl, qrSvg } from "../src/lib/receipt";


test("formatRef: يحوّل id الداخلي إلى مرجع ظاهر", () => {
  assert.equal(formatRef(1), "TRF-1001");
  assert.equal(formatRef(25), "TRF-1025");
});

test("parseRef: يعيد id الصحيح ويتجاهل حالة الأحرف والمسافات", () => {
  assert.equal(parseRef("TRF-1001"), 1);
  assert.equal(parseRef("  trf-1025 "), 25);
});

test("parseRef: يرفض المدخلات الخاطئة", () => {
  assert.equal(parseRef("abc"), null);
  assert.equal(parseRef("TRF-"), null);
  assert.equal(parseRef("TRF-1000"), null); // id = 0
  assert.equal(parseRef("TRF-5"), null); // id سالب
  assert.equal(parseRef("TRF-99999999999999"), null); // أكبر من الحد
});

test("formatRef و parseRef متعاكسان", () => {
  for (const id of [1, 2, 99, 12345]) {
    assert.equal(parseRef(formatRef(id)), id);
  }
});

// ---------- رقم المركبة والمبالغ ----------

test("normalizePlate: يزيل المسافات والشرطات ويحوّل الأرقام العربية", () => {
  assert.equal(normalizePlate("خ 1234"), "خ1234");
  assert.equal(normalizePlate("خ-١٢٣٤"), "خ1234");
  assert.equal(normalizePlate("abc_12.3"), "ABC123");
});

test("formatMoney: يضيف الفواصل والعملة", () => {
  assert.equal(formatMoney(50000), "50,000 ج.س");
});

// ---------- الإيصال والتوقيع ----------

const sample = {
  receiptNo: "RCP-ABCD1234",
  ref: "TRF-1001",
  amount: 50000,
  paidAt: new Date("2026-01-01T10:00:00Z"),
};

test("newReceiptNo: شكل الرقم صحيح وغير مكرر", () => {
  const a = newReceiptNo();
  const b = newReceiptNo();
  assert.match(a, /^RCP-[0-9A-F]{8}$/);
  assert.notEqual(a, b);
});

test("signReceipt: نفس البيانات تعطي نفس التوقيع", () => {
  assert.equal(signReceipt(sample), signReceipt({ ...sample }));
  assert.match(signReceipt(sample), /^[0-9a-f]{64}$/);
});

test("signReceipt: أي تغيير في المبلغ أو المرجع أو الرقم يغيّر التوقيع (كشف التلاعب)", () => {
  const original = signReceipt(sample);
  assert.notEqual(signReceipt({ ...sample, amount: 1 }), original);
  assert.notEqual(signReceipt({ ...sample, ref: "TRF-1002" }), original);
  assert.notEqual(signReceipt({ ...sample, receiptNo: "RCP-00000000" }), original);
  assert.notEqual(signReceipt({ ...sample, paidAt: new Date("2026-01-02T10:00:00Z") }), original);
});

test("verifyUrl: الرابط يحتوي رقم الإيصال", () => {
  assert.match(verifyUrl("RCP-ABCD1234"), /\/verify\?receipt=RCP-ABCD1234$/);
});

test("qrSvg: يولّد صورة SVG", async () => {
  const svg = await qrSvg(verifyUrl("RCP-ABCD1234"));
  assert.ok(svg.includes("<svg"));
});