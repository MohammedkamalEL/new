import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    $transaction: vi.fn(),
  },
  tx: {
    objection: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    violation: {
      update: vi.fn(),
    },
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

import { resolveObjection } from "./admin";

function createFormData({
  id = "8",
  decision = "ACCEPTED",
  reply = "  Reviewed by admin  ",
}: {
  id?: string;
  decision?: string;
  reply?: string;
} = {}) {
  const formData = new FormData();
  formData.set("id", id);
  formData.set("decision", decision);
  formData.set("reply", reply);
  return formData;
}

describe("resolveObjection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.db.$transaction.mockImplementation(
      (callback: (tx: typeof mocks.tx) => Promise<unknown>) => callback(mocks.tx),
    );
    mocks.tx.objection.findUnique.mockResolvedValue({
      id: 8,
      violationId: 2,
      status: "PENDING",
    });
    mocks.tx.objection.update.mockResolvedValue({});
    mocks.tx.violation.update.mockResolvedValue({});
    mocks.logAudit.mockResolvedValue(undefined);
    mocks.requireRole.mockResolvedValue({
      id: "ADM-01",
      role: "ADMIN",
      name: "Admin",
      badgeOrPlate: "ADMIN-99",
      verifiedMethod: "FACE_ID",
    });
  });

  it.each([
    ["ACCEPTED", "CANCELLED", "OBJECTION_ACCEPTED"],
    ["REJECTED", "UNPAID", "OBJECTION_REJECTED"],
  ] as const)(
    "records a %s decision and updates the linked violation",
    async (decision, violationStatus, auditAction) => {
      await expect(
        resolveObjection(createFormData({ decision })),
      ).rejects.toThrow("redirect:/admin/objections");

      expect(mocks.tx.objection.update).toHaveBeenCalledWith({
        where: { id: 8 },
        data: {
          status: decision,
          adminReply: "Reviewed by admin",
          resolvedAt: expect.any(Date),
        },
      });
      expect(mocks.tx.violation.update).toHaveBeenCalledWith({
        where: { id: 2 },
        data: { status: violationStatus },
      });
      expect(mocks.logAudit).toHaveBeenCalledWith(mocks.tx, {
        action: auditAction,
        refId: "TRF-1002",
        actor: "Admin [FACE_ID]",
        details: { objectionId: 8, reply: "Reviewed by admin" },
      });
    },
  );

  it.each([
    { id: "invalid", decision: "ACCEPTED", reply: "Valid reply" },
    { id: "8", decision: "UNKNOWN", reply: "Valid reply" },
    { id: "8", decision: "REJECTED", reply: "   " },
  ])("rejects invalid form data", async (fields) => {
    await expect(resolveObjection(createFormData(fields))).rejects.toThrow(
      "redirect:/admin/objections",
    );
    expect(mocks.db.$transaction).not.toHaveBeenCalled();
  });

  it.each([null, { id: 8, violationId: 2, status: "REJECTED" }])(
    "does not alter an objection that is missing or no longer pending",
    async (objection) => {
      mocks.tx.objection.findUnique.mockResolvedValue(objection);

      await expect(resolveObjection(createFormData())).rejects.toThrow(
        "redirect:/admin/objections",
      );

      expect(mocks.tx.objection.update).not.toHaveBeenCalled();
      expect(mocks.tx.violation.update).not.toHaveBeenCalled();
      expect(mocks.logAudit).not.toHaveBeenCalled();
    },
  );
});
