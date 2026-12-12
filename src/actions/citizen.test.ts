import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: { $transaction: vi.fn() },
  tx: {
    violation: { findUnique: vi.fn(), update: vi.fn() },
    objection: { create: vi.fn() },
  },
  logAudit: vi.fn(),
  requireRole: vi.fn(),
  redirect: vi.fn((path: string): never => {
    throw new Error(`redirect:${path}`);
  }),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/auth", () => ({ requireRole: mocks.requireRole }));
vi.mock("@/lib/audit", () => ({ logAudit: mocks.logAudit }));
vi.mock("@/lib/payment", () => ({ payOnce: vi.fn() }));

import { submitObjection } from "./citizen";

const REASON = "المخالفة سُجلت على مركبة ليست لي";

function form() {
  const f = new FormData();
  f.set("ref", "TRF-1001");
  f.set("reason", REASON);
  return f;
}

describe("submitObjection — سجل التدقيق", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.db.$transaction.mockImplementation((cb: (tx: typeof mocks.tx) => Promise<unknown>) => cb(mocks.tx));
    mocks.tx.violation.findUnique.mockResolvedValue({ id: 1, plate: "خ1234", status: "UNPAID" });
    mocks.tx.violation.update.mockResolvedValue({});
    mocks.tx.objection.create.mockResolvedValue({});
    mocks.logAudit.mockResolvedValue(undefined);
  });

  it("يضيف معرّف SudaPass إلى details دون تغيير الإجراء", async () => {
    mocks.requireRole.mockResolvedValue({
      id: "SP-DEMO-1234",
      role: "CITIZEN",
      name: "أحمد الطيب",
      badgeOrPlate: "خ1234",
      verifiedMethod: "SUDAPASS",
      sudapassId: "SP-DEMO-1234",
    });

    await expect(submitObjection(form())).rejects.toThrow("redirect:/citizen/TRF-1001?objected=1");

    expect(mocks.logAudit).toHaveBeenCalledWith(mocks.tx, {
      action: "OBJECTION_SUBMITTED",
      refId: "TRF-1001",
      actor: "أحمد الطيب (خ1234)",
      details: { reason: REASON, sudapassId: "SP-DEMO-1234", authMethod: "SUDAPASS_SIMULATED" },
    });
  });

  it("بدون SudaPass تبقى details كما كانت (السبب فقط)", async () => {
    mocks.requireRole.mockResolvedValue({
      id: "CIT-1234",
      role: "CITIZEN",
      name: "مواطن — خ1234",
      badgeOrPlate: "خ1234",
      verifiedMethod: "OTP_PLATE",
    });

    await expect(submitObjection(form())).rejects.toThrow("redirect:/citizen/TRF-1001?objected=1");

    expect(mocks.logAudit).toHaveBeenCalledWith(
      mocks.tx,
      expect.objectContaining({ action: "OBJECTION_SUBMITTED", details: { reason: REASON } }),
    );
  });
});
