import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const {
  mockStartSession,
  mockVerifyPayUPayment,
  mockVerifyPayUResponseHash,
  mockFindPaymentAttempt,
  mockMarkPaymentFailed,
  mockMarkPaymentSuccessful,
  mockMarkPaymentRequiresReview,
  mockFindInvoice,
  mockMarkInvoicePaid,
} = vi.hoisted(() => ({
  mockStartSession: vi.fn(),
  mockVerifyPayUPayment: vi.fn(),
  mockVerifyPayUResponseHash: vi.fn(),
  mockFindPaymentAttempt: vi.fn(),
  mockMarkPaymentFailed: vi.fn(),
  mockMarkPaymentSuccessful: vi.fn(),
  mockMarkPaymentRequiresReview: vi.fn(),
  mockFindInvoice: vi.fn(),
  mockMarkInvoicePaid: vi.fn(),
}));

vi.mock("mongoose", () => ({
  default: {
    startSession: mockStartSession,
  },
}));

vi.mock("../src/services/payuVerificationService.js", () => ({
  verifyPayUPayment: mockVerifyPayUPayment,
}));

vi.mock("../src/utils/payuHash.js", () => ({
  verifyPayUResponseHash: mockVerifyPayUResponseHash,
}));

vi.mock("../src/repositories/paymentAttemptRepository.js", () => ({
  findPaymentAttemptByTxnId: mockFindPaymentAttempt,
  markPaymentAttemptFailed: mockMarkPaymentFailed,
  markPaymentAttemptSuccessful: mockMarkPaymentSuccessful,
  markPaymentAttemptRequiresReview: mockMarkPaymentRequiresReview,
}));

vi.mock("../src/repositories/invoiceRepository.js", () => ({
  findInvoiceForWebhook: mockFindInvoice,
  markInvoiceAsPaid: mockMarkInvoicePaid,
}));

vi.mock("../src/services/receiptDeliveryService.js", () => ({
  deliverPaymentReceipt: vi.fn().mockResolvedValue({
    sent: true,
  }),
}));

import { settlePayUPayment } from "../src/services/payuSettlementService.js";

import { deliverPaymentReceipt } from
  "../src/services/receiptDeliveryService.js";

const invoiceId = "507f1f77bcf86cd799439011";
const clientId = "507f1f77bcf86cd799439022";
const txnid = `VP${"a".repeat(32)}`;
const mihpayid = "PAYU-123456";

const attempt = {
  invoiceId,
  clientId,
  txnid,
  amountMinor: 15000,
  currency: "INR",
  status: "PENDING",
};

const invoice = {
  _id: invoiceId,
  clientId,
  amountMinor: 15000,
  currency: "INR",
  status: "UNPAID",
};

const callback = {
  key: "test-key",
  txnid,
  amount: "150.00",
  productinfo: "VaultPay Invoice INV-001",
  firstname: "Alex",
  email: "alex@example.com",
  status: "success",
  udf1: invoiceId,
  udf2: "",
  udf3: "",
  udf4: "",
  udf5: "",
  mihpayid,
  hash: "valid-hash",
};

const verifiedTransaction = {
  txnid,
  amt: "150.00",
  status: "success",
  unmappedstatus: "captured",
  mihpayid,
};

describe("PayU Settlement Service", () => {
  let session;

  beforeEach(() => {
    vi.clearAllMocks();
    deliverPaymentReceipt.mockResolvedValue({ sent: true });

    session = {
      withTransaction: vi.fn(async (callbackFn) => callbackFn()),
      endSession: vi.fn().mockResolvedValue(undefined),
    };

    mockStartSession.mockResolvedValue(session);

    mockVerifyPayUResponseHash.mockReturnValue(true);

    mockFindPaymentAttempt.mockResolvedValue(attempt);
    mockVerifyPayUPayment.mockResolvedValue(verifiedTransaction);

    mockFindInvoice.mockResolvedValue(invoice);

    mockMarkPaymentFailed.mockResolvedValue({
      ...attempt,
      status: "FAILED",
    });

    mockMarkPaymentSuccessful.mockResolvedValue({
      ...attempt,
      status: "SUCCESS",
      mihpayid,
    });

    mockMarkPaymentRequiresReview.mockResolvedValue({
      ...attempt,
      status: "REQUIRES_REVIEW",
      mihpayid,
    });

    mockMarkInvoicePaid.mockResolvedValue({
      ...invoice,
      status: "PAID",
    });
  });

  it("rejects an invalid PayU response hash", async () => {
    mockVerifyPayUResponseHash.mockReturnValue(false);

    await expect(
      settlePayUPayment(callback)
    ).rejects.toMatchObject({
      statusCode: 400,
      message: "Invalid PayU response hash",
    });

    expect(mockFindPaymentAttempt).not.toHaveBeenCalled();
    expect(mockVerifyPayUPayment).not.toHaveBeenCalled();
  });

  it("rejects an unknown payment attempt", async () => {
    mockFindPaymentAttempt.mockResolvedValue(null);

    await expect(
      settlePayUPayment(callback)
    ).rejects.toMatchObject({
      statusCode: 404,
    });

    expect(mockVerifyPayUPayment).not.toHaveBeenCalled();
  });

  it("rejects callback amount mismatch", async () => {
    const invalidCallback = {
      ...callback,
      amount: "999.00",
    };

    await expect(
      settlePayUPayment(invalidCallback)
    ).rejects.toMatchObject({
      statusCode: 400,
      message: "Payment details do not match our records",
    });

    expect(mockVerifyPayUPayment).not.toHaveBeenCalled();
  });

  it("rejects invoice ID mismatch in callback", async () => {
    const invalidCallback = {
      ...callback,
      udf1: "507f1f77bcf86cd799439099",
    };

    await expect(
      settlePayUPayment(invalidCallback)
    ).rejects.toMatchObject({
      statusCode: 400,
    });

    expect(mockVerifyPayUPayment).not.toHaveBeenCalled();
  });

  it("keeps the payment pending when PayU verifies pending status", async () => {
    mockVerifyPayUPayment.mockResolvedValue({
      ...verifiedTransaction,
      status: "pending",
      unmappedstatus: "pending",
    });

    const result = await settlePayUPayment({
      ...callback,
      status: "pending",
    });

    expect(result).toEqual({ pending: true });
    expect(mockMarkPaymentSuccessful).not.toHaveBeenCalled();
    expect(mockMarkPaymentFailed).not.toHaveBeenCalled();
    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();
  });

  it("records a verified failed payment", async () => {
    mockVerifyPayUPayment.mockResolvedValue({
      ...verifiedTransaction,
      status: "failure",
      unmappedstatus: "failed",
    });

    const result = await settlePayUPayment({
      ...callback,
      status: "failure",
    });

    expect(result).toEqual({
      alreadyProcessed: false,
      failed: true,
      cancelled: false,
    });

    expect(mockMarkPaymentFailed).toHaveBeenCalledWith({
      txnid,
      status: "FAILED",
      failureReason: "PayU reported payment failure",
    });

    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();
  });

  it("records a customer-cancelled payment", async () => {
    mockVerifyPayUPayment.mockResolvedValue({
      ...verifiedTransaction,
      status: "failure",
      unmappedstatus: "userCancelled",
    });

    const result = await settlePayUPayment({
      ...callback,
      status: "failure",
    });

    expect(result.cancelled).toBe(true);

    expect(mockMarkPaymentFailed).toHaveBeenCalledWith({
      txnid,
      status: "CANCELLED",
      failureReason: "Payment was cancelled by the customer",
    });
  });

  it("rejects callback and PayU verification status mismatch", async () => {
    mockVerifyPayUPayment.mockResolvedValue({
      ...verifiedTransaction,
      status: "failure",
      unmappedstatus: "failed",
    });

    await expect(
      settlePayUPayment(callback)
    ).rejects.toMatchObject({
      statusCode: 409,
    });

    expect(mockMarkPaymentFailed).not.toHaveBeenCalled();
    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();
  });

  it("rejects a verified transaction amount mismatch", async () => {
    mockVerifyPayUPayment.mockResolvedValue({
      ...verifiedTransaction,
      amt: "999.00",
    });

    await expect(
      settlePayUPayment(callback)
    ).rejects.toMatchObject({
      statusCode: 400,
      message: "PayU transaction details do not match our records",
    });
  });

  it("rejects a conflicting PayU payment reference", async () => {
    mockVerifyPayUPayment.mockResolvedValue({
      ...verifiedTransaction,
      mihpayid: "DIFFERENT-REFERENCE",
    });

    await expect(
      settlePayUPayment(callback)
    ).rejects.toMatchObject({
      statusCode: 400,
      message: "PayU payment reference does not match",
    });
  });

  it("settles a verified successful payment atomically", async () => {
    const result = await settlePayUPayment(callback);

    expect(result).toEqual({
      alreadyProcessed: false,
    });

    expect(mockStartSession).toHaveBeenCalledOnce();
    expect(mockFindPaymentAttempt).toHaveBeenCalledTimes(2);
    expect(mockFindPaymentAttempt).toHaveBeenLastCalledWith(
      txnid,
      session
    );
    expect(session.withTransaction).toHaveBeenCalledOnce();

    expect(mockFindInvoice).toHaveBeenCalledWith(
      invoiceId,
      session
    );

    expect(mockMarkPaymentSuccessful).toHaveBeenCalledWith(
      {
        txnid,
        mihpayid,
      },
      session
    );

    expect(mockMarkInvoicePaid).toHaveBeenCalledWith(
      { invoiceId },
      session
    );

    expect(session.endSession).toHaveBeenCalledOnce();
    expect(deliverPaymentReceipt).toHaveBeenCalledWith(txnid);
  });

  it("preserves a captured payment for review when invoice is already paid", async () => {
    mockFindInvoice.mockResolvedValue({
      ...invoice,
      status: "PAID",
    });

    const result = await settlePayUPayment(callback);

    expect(result).toEqual({
      requiresReview: true,
    });

    expect(mockMarkPaymentRequiresReview).toHaveBeenCalledWith(
      expect.objectContaining({
        txnid,
        mihpayid,
        failureReason: expect.stringContaining(
          "Manual reconciliation required"
        ),
      }),
      session
    );

    expect(mockMarkPaymentSuccessful).not.toHaveBeenCalled();
    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();
  });

  it("preserves a captured payment for review when invoice is void", async () => {
    mockFindInvoice.mockResolvedValue({
      ...invoice,
      status: "VOID",
    });

    const result = await settlePayUPayment(callback);

    expect(result.requiresReview).toBe(true);
    expect(mockMarkPaymentRequiresReview).toHaveBeenCalledOnce();
    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();
  });

  it("rejects an invoice belonging to a different client", async () => {
    mockFindInvoice.mockResolvedValue({
      ...invoice,
      clientId: "507f1f77bcf86cd799439099",
    });

    await expect(
      settlePayUPayment(callback)
    ).rejects.toMatchObject({
      statusCode: 409,
      message: "Invoice does not match the original payment attempt",
    });

    expect(mockMarkPaymentSuccessful).not.toHaveBeenCalled();
    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();
  });

  it("does not settle a payment twice when the same successful callback arrives", async () => {
    mockFindPaymentAttempt.mockResolvedValue({
      ...attempt,
      status: "SUCCESS",
      mihpayid,
    });

    const result = await settlePayUPayment(callback);

    expect(result).toEqual({
      alreadyProcessed: true,
    });
    expect(deliverPaymentReceipt).toHaveBeenCalledWith(txnid);
    expect(mockMarkPaymentSuccessful).not.toHaveBeenCalled();
    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();

  });

  it("rejects a duplicate successful callback with a different payment reference", async () => {
    mockFindPaymentAttempt.mockResolvedValue({
      ...attempt,
      status: "SUCCESS",
      mihpayid: "OLD-REFERENCE",
    });

    await expect(
      settlePayUPayment(callback)
    ).rejects.toMatchObject({
      statusCode: 409,
      message: "Conflicting successful payment reference",
    });
  });

  it("does not mark payment failed when PayU verification service is unavailable", async () => {
    mockVerifyPayUPayment.mockRejectedValue(
      Object.assign(
        new Error("Unable to contact PayU verification service"),
        { statusCode: 502 }
      )
    );

    await expect(
      settlePayUPayment(callback)
    ).rejects.toMatchObject({
      statusCode: 502,
    });

    expect(mockMarkPaymentFailed).not.toHaveBeenCalled();
    expect(mockMarkPaymentSuccessful).not.toHaveBeenCalled();
    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();
  });

  it("does not settle payment when invoice is missing", async () => {
    mockFindInvoice.mockResolvedValue(null);

    await expect(
      settlePayUPayment(callback)
    ).rejects.toMatchObject({
      statusCode: 404,
      message: "Invoice not found",
    });

    expect(mockMarkPaymentSuccessful).not.toHaveBeenCalled();
    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();
  });


  it("moves a previously failed attempt to review when PayU later verifies success", async () => {
    mockFindPaymentAttempt.mockResolvedValue({
      ...attempt,
      status: "FAILED",
      failureReason: "Previous failure callback",
    });

    const result = await settlePayUPayment(callback);

    expect(result).toEqual({
      requiresReview: true,
    });

    expect(mockMarkPaymentRequiresReview).toHaveBeenCalledWith(
      expect.objectContaining({
        txnid,
        mihpayid,
        failureReason: expect.stringContaining("previously FAILED"),
      }),
      session
    );

    expect(mockMarkPaymentSuccessful).not.toHaveBeenCalled();
    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it("moves a previously cancelled attempt to review when PayU later verifies success", async () => {
    mockFindPaymentAttempt.mockResolvedValue({
      ...attempt,
      status: "CANCELLED",
      failureReason: "Customer cancellation",
    });

    const result = await settlePayUPayment(callback);

    expect(result).toEqual({
      requiresReview: true,
    });

    expect(mockMarkPaymentRequiresReview).toHaveBeenCalledWith(
      expect.objectContaining({
        txnid,
        mihpayid,
        failureReason: expect.stringContaining("previously CANCELLED"),
      }),
      session
    );

    expect(mockMarkPaymentSuccessful).not.toHaveBeenCalled();
    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();
  });

  it("moves a concurrently failed attempt to review when PayU verifies success", async () => {
    mockFindPaymentAttempt
      .mockResolvedValueOnce(attempt)
      .mockResolvedValueOnce({
        ...attempt,
        status: "FAILED",
      });

    const result = await settlePayUPayment(callback);

    expect(result).toEqual({ requiresReview: true });

    expect(mockMarkPaymentRequiresReview).toHaveBeenCalledWith(
      expect.objectContaining({
        txnid,
        mihpayid,
        failureReason: expect.stringContaining("previously FAILED"),
      }),
      session
    );

    expect(mockMarkPaymentSuccessful).not.toHaveBeenCalled();
    expect(mockMarkInvoicePaid).not.toHaveBeenCalled();
  });

  it("keeps payment successful when receipt delivery fails", async () => {
    deliverPaymentReceipt.mockResolvedValue({
      sent: false,
      error: "SMTP connection failed",
    });

    const result = await settlePayUPayment(callback);

    expect(result).toEqual({
      alreadyProcessed: false,
    });

    expect(mockMarkPaymentSuccessful).toHaveBeenCalledOnce();
    expect(mockMarkInvoicePaid).toHaveBeenCalledOnce();

    expect(deliverPaymentReceipt).toHaveBeenCalledWith(txnid);
    expect(session.endSession).toHaveBeenCalledOnce();
  });

});
