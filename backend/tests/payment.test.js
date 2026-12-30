
import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  mockFindPayableInvoice,
  mockCreatePaymentAttempt,
  mockGeneratePayURequestHash,
} = vi.hoisted(() => ({
  mockFindPayableInvoice: vi.fn(),
  mockCreatePaymentAttempt: vi.fn(),
  mockGeneratePayURequestHash: vi.fn(),
}));

vi.mock("../src/config/payu.js", () => ({
  default: {
    key: "test_merchant_key",
    salt: "test_merchant_salt",
    checkoutUrl: "https://test.payu.in/_payment",
    verifyUrl: "https://test.payu.in/merchant/postservice.php?form=2",
  },
}));

vi.mock("../src/config/environment.js", () => ({
  default: {
    BACKEND_URL: "http://localhost:5000",
  },
}));

vi.mock("../src/repositories/invoiceRepository.js", () => ({
  findPayableInvoice: mockFindPayableInvoice,
}));

vi.mock("../src/repositories/paymentAttemptRepository.js", () => ({
  createPaymentAttempt: mockCreatePaymentAttempt,
}));

vi.mock("../src/utils/payuHash.js", () => ({
  generatePayURequestHash: mockGeneratePayURequestHash,
}));

import { createInvoicePayment } from "../src/services/paymentService.js";

const invoiceId = "507f1f77bcf86cd799439011";

const client = {
  id: "507f1f77bcf86cd799439022",
  name: "Alex Morgan",
  email: "alex@example.com",
};

const mockInvoice = {
  _id: { toString: () => invoiceId },
  invoiceNumber: "INV-001",
  clientId: client.id,
  amountMinor: 15000,
  currency: "INR",
  status: "UNPAID",
};

describe("PayU Payment Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockFindPayableInvoice.mockResolvedValue(mockInvoice);
    mockCreatePaymentAttempt.mockResolvedValue({});
    mockGeneratePayURequestHash.mockReturnValue("mocked_sha512_hash");
  });

  it("rejects payment when invoice is not payable", async () => {
    mockFindPayableInvoice.mockResolvedValue(null);

    await expect(
      createInvoicePayment(invoiceId, client, "9876543210")
    ).rejects.toMatchObject({
      statusCode: 404,
      message: "Payable invoice not found",
    });

    expect(mockCreatePaymentAttempt).not.toHaveBeenCalled();
  });

  it("looks up the invoice using the authenticated client ID", async () => {
    await createInvoicePayment(invoiceId, client, "9876543210");

    expect(mockFindPayableInvoice).toHaveBeenCalledWith(
      invoiceId,
      client.id
    );
  });

  it("creates a unique PayU transaction ID", async () => {
    const result = await createInvoicePayment(
      invoiceId,
      client,
      "9876543210"
    );

    expect(result.params.txnid).toMatch(/^VP[a-f0-9]{32}$/);
  });

  it("formats the invoice amount as INR with two decimal places", async () => {
    const result = await createInvoicePayment(
      invoiceId,
      client,
      "9876543210"
    );

    expect(result.params.amount).toBe("150.00");
    expect(result.params.amount).not.toBe("15000");
  });

  it("creates a payment attempt in the database", async () => {
    await createInvoicePayment(invoiceId, client, "9876543210");

    expect(mockCreatePaymentAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        invoiceId: mockInvoice._id,
        clientId: client.id,
        amountMinor: 15000,
        currency: "INR",
      })
    );
  });

  it("generates the checkout hash using server-side payment details", async () => {
    const result = await createInvoicePayment(
      invoiceId,
      client,
      "9876543210"
    );

    expect(mockGeneratePayURequestHash).toHaveBeenCalledWith(
      expect.objectContaining({
        txnid: result.params.txnid,
        amount: "150.00",
        productinfo: "VaultPay Invoice INV-001",
        firstname: "Alex Morgan",
        email: client.email,
        udf1: invoiceId,
      })
    );

    expect(result.params.hash).toBe("mocked_sha512_hash");
  });

  it("returns the PayU hosted checkout URL and required parameters", async () => {
    const result = await createInvoicePayment(
      invoiceId,
      client,
      "9876543210"
    );

    expect(result.checkoutUrl).toBe(
      "https://test.payu.in/_payment"
    );

    expect(result.params).toEqual(
      expect.objectContaining({
        key: "test_merchant_key",
        amount: "150.00",
        productinfo: "VaultPay Invoice INV-001",
        firstname: "Alex Morgan",
        email: client.email,
        phone: "9876543210",
        surl: "http://localhost:5000/api/payments/payu/callback",
        furl: "http://localhost:5000/api/payments/payu/callback",
        udf1: invoiceId,
        hash: "mocked_sha512_hash",
      })
    );
  });

  it("does not expose the merchant salt in checkout parameters", async () => {
    const result = await createInvoicePayment(
      invoiceId,
      client,
      "9876543210"
    );

    expect(JSON.stringify(result)).not.toContain("test_merchant_salt");
  });

  it("creates a new transaction ID for every payment attempt", async () => {
    const first = await createInvoicePayment(
      invoiceId,
      client,
      "9876543210"
    );

    const second = await createInvoicePayment(
      invoiceId,
      client,
      "9876543210"
    );

    expect(first.params.txnid).not.toBe(second.params.txnid);
    expect(mockCreatePaymentAttempt).toHaveBeenCalledTimes(2);
  });
});
