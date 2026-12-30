import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/environment.js", () => ({
  default: {
    CLIENT_URL: "http://localhost:5173",
  },
}));

vi.mock("../src/services/payuSettlementService.js", () => ({
  settlePayUPayment: vi.fn(),
}));

vi.mock("../src/repositories/paymentAttemptRepository.js", () => ({
  findPaymentAttemptByTxnId: vi.fn(),
}));

import { handlePayUCallback } from "../src/controllers/payuCallbackController.js";
import { handlePayUWebhook } from "../src/controllers/payuWebhookController.js";
import { settlePayUPayment } from "../src/services/payuSettlementService.js";
import { findPaymentAttemptByTxnId } from "../src/repositories/paymentAttemptRepository.js";

const txnid = `VP${"a".repeat(32)}`;

const attempt = {
  txnid,
  invoiceId: {
    toString: () => "invoice-123",
  },
  status: "PENDING",
};

const makeResponse = () => ({
  redirect: vi.fn(),
  status: vi.fn().mockReturnThis(),
  json: vi.fn().mockReturnThis(),
});

const getRedirectUrl = (res) =>
  new URL(res.redirect.mock.calls[0][1]);

describe("PayU Callback Controller", () => {
  let req;
  let res;

  beforeEach(() => {
    req = {
      body: { txnid },
    };

    res = makeResponse();

    findPaymentAttemptByTxnId.mockResolvedValue(attempt);
    settlePayUPayment.mockResolvedValue({});
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("redirects to processing when transaction ID is missing", async () => {
    req.body = {};

    await handlePayUCallback(req, res);

    expect(res.redirect).toHaveBeenCalledOnce();
    expect(getRedirectUrl(res).searchParams.get("status")).toBe("processing");
    expect(settlePayUPayment).not.toHaveBeenCalled();
  });

  it("redirects to processing when the attempt does not exist", async () => {
    findPaymentAttemptByTxnId.mockResolvedValue(null);

    await handlePayUCallback(req, res);

    expect(getRedirectUrl(res).searchParams.get("status")).toBe("processing");
    expect(settlePayUPayment).not.toHaveBeenCalled();
  });

  it("redirects pending payments to processing", async () => {
    settlePayUPayment.mockResolvedValue({ pending: true });

    await handlePayUCallback(req, res);

    const url = getRedirectUrl(res);

    expect(url.searchParams.get("status")).toBe("processing");
    expect(url.searchParams.get("invoiceId")).toBe("invoice-123");
  });

  it("redirects payments requiring review to review", async () => {
    settlePayUPayment.mockResolvedValue({ requiresReview: true });

    await handlePayUCallback(req, res);

    expect(getRedirectUrl(res).searchParams.get("status")).toBe("review");
  });

  it("redirects failed payments to failed", async () => {
    settlePayUPayment.mockResolvedValue({ failed: true });

    await handlePayUCallback(req, res);

    expect(getRedirectUrl(res).searchParams.get("status")).toBe("failed");
  });

  it("redirects cancelled payments to cancelled", async () => {
    settlePayUPayment.mockResolvedValue({
      failed: true,
      cancelled: true,
    });

    await handlePayUCallback(req, res);

    expect(getRedirectUrl(res).searchParams.get("status")).toBe("cancelled");
  });

  it("uses the existing attempt status for already processed payments", async () => {
    findPaymentAttemptByTxnId.mockResolvedValue({
      ...attempt,
      status: "SUCCESS",
    });

    settlePayUPayment.mockResolvedValue({ alreadyProcessed: true });

    await handlePayUCallback(req, res);

    expect(getRedirectUrl(res).searchParams.get("status")).toBe("success");
  });


  it("uses the latest database status after a concurrent callback is processed", async () => {
    findPaymentAttemptByTxnId
      .mockResolvedValueOnce(attempt)
      .mockResolvedValueOnce({
        ...attempt,
        status: "SUCCESS",
      });

    settlePayUPayment.mockResolvedValue({
      alreadyProcessed: true,
    });

    await handlePayUCallback(req, res);

    expect(findPaymentAttemptByTxnId).toHaveBeenCalledTimes(2);
    expect(getRedirectUrl(res).searchParams.get("status")).toBe("success");
  });


  it("redirects unexpected settlement errors to processing", async () => {
    settlePayUPayment.mockRejectedValue(new Error("Verification failed"));

    await handlePayUCallback(req, res);

    expect(getRedirectUrl(res).searchParams.get("status")).toBe("processing");
  });
});

describe("PayU Webhook Controller", () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = {
      body: { txnid },
    };

    res = makeResponse();
    next = vi.fn();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("returns HTTP 200 after processing a notification", async () => {
    settlePayUPayment.mockResolvedValue({
      pending: false,
      failed: false,
      cancelled: false,
      requiresReview: false,
      alreadyProcessed: false,
    });

    await handlePayUWebhook(req, res, next);

    expect(res.status).toHaveBeenCalledWith(200);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: "PayU notification processed",
      data: {
        pending: false,
        failed: false,
        cancelled: false,
        requiresReview: false,
        alreadyProcessed: false,
      },
    });

    expect(next).not.toHaveBeenCalled();
  });

  it("forwards settlement errors to Express error handling", async () => {
    const error = new Error("Settlement failed");

    settlePayUPayment.mockRejectedValue(error);

    await handlePayUWebhook(req, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.status).not.toHaveBeenCalled();
  });
});
