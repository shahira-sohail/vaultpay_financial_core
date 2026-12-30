import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  claimReceiptDelivery: vi.fn(),
  findReceiptDataByTxnId: vi.fn(),
  setReceiptFileId: vi.fn(),
  markReceiptSent: vi.fn(),
  markReceiptFailed: vi.fn(),
  generateReceiptPdf: vi.fn(),
  storeReceiptPdf: vi.fn(),
  readReceiptPdf: vi.fn(),
  sendReceiptEmail: vi.fn(),
}));

vi.mock("../src/repositories/paymentAttemptRepository.js", () => ({
  claimReceiptDelivery: mocks.claimReceiptDelivery,
  findReceiptDataByTxnId: mocks.findReceiptDataByTxnId,
  setReceiptFileId: mocks.setReceiptFileId,
  markReceiptSent: mocks.markReceiptSent,
  markReceiptFailed: mocks.markReceiptFailed,
}));

vi.mock("../src/services/receiptPdfService.js", () => ({
  generateReceiptPdf: mocks.generateReceiptPdf,
}));

vi.mock("../src/services/receiptStorageService.js", () => ({
  storeReceiptPdf: mocks.storeReceiptPdf,
  readReceiptPdf: mocks.readReceiptPdf,
}));

vi.mock("../src/services/emailService.js", () => ({
  sendReceiptEmail: mocks.sendReceiptEmail,
}));

import { deliverPaymentReceipt } from
  "../src/services/receiptDeliveryService.js";

describe("Payment Receipt Delivery Service", () => {
  const txnid = "TXN-RECEIPT-001";

  const attempt = {
    txnid,
    mihpayid: "PAYU-REF-001",
    receiptFileId: null,
  };

  const invoice = {
    _id: "invoice-001",
    invoiceNumber: "INV-001",
    description: "Software Development Services",
    amountMinor: 150000,
    currency: "INR",
    paidAt: new Date(),
  };

  const client = {
    _id: "client-001",
    name: "Test Customer",
    email: "customer@example.com",
  };

  const pdfBuffer = Buffer.from("Test PDF receipt");

  beforeEach(() => {
    vi.clearAllMocks();

    mocks.claimReceiptDelivery.mockResolvedValue(attempt);

    mocks.findReceiptDataByTxnId.mockResolvedValue({
      invoiceId: invoice,
      clientId: client,
    });

    mocks.generateReceiptPdf.mockResolvedValue(pdfBuffer);
    mocks.storeReceiptPdf.mockResolvedValue("receipt-file-001");
    mocks.setReceiptFileId.mockResolvedValue({});
    mocks.sendReceiptEmail.mockResolvedValue({});
    mocks.markReceiptSent.mockResolvedValue({});
    mocks.markReceiptFailed.mockResolvedValue({});
    mocks.readReceiptPdf.mockResolvedValue(pdfBuffer);
  });

  it("should generate, store and email a new receipt", async () => {
    const result = await deliverPaymentReceipt(txnid);

    expect(result).toEqual({ sent: true });

    expect(mocks.claimReceiptDelivery).toHaveBeenCalledWith(txnid);

    expect(mocks.generateReceiptPdf).toHaveBeenCalledWith({
      invoice,
      client,
      attempt,
    });

    expect(mocks.storeReceiptPdf).toHaveBeenCalledWith(
      pdfBuffer,
      expect.objectContaining({
        txnid,
        invoiceId: "invoice-001",
        clientId: "client-001",
      })
    );

    expect(mocks.setReceiptFileId).toHaveBeenCalledWith(
      txnid,
      "receipt-file-001"
    );

    expect(mocks.sendReceiptEmail).toHaveBeenCalledWith({
      recipient: client.email,
      invoiceNumber: invoice.invoiceNumber,
      pdfBuffer,
    });

    expect(mocks.markReceiptSent).toHaveBeenCalledWith(txnid);
  });

  it("should skip delivery when another process has claimed it", async () => {
    mocks.claimReceiptDelivery.mockResolvedValue(null);

    const result = await deliverPaymentReceipt(txnid);

    expect(result).toEqual({ skipped: true });
    expect(mocks.findReceiptDataByTxnId).not.toHaveBeenCalled();
    expect(mocks.sendReceiptEmail).not.toHaveBeenCalled();
  });

  it("should reuse an existing stored PDF during retry", async () => {
    const existingAttempt = {
      ...attempt,
      receiptFileId: "existing-file-001",
    };

    mocks.claimReceiptDelivery.mockResolvedValue(existingAttempt);

    const result = await deliverPaymentReceipt(txnid);

    expect(result).toEqual({ sent: true });

    expect(mocks.readReceiptPdf).toHaveBeenCalledWith(
      "existing-file-001"
    );

    expect(mocks.generateReceiptPdf).not.toHaveBeenCalled();
    expect(mocks.storeReceiptPdf).not.toHaveBeenCalled();
    expect(mocks.setReceiptFileId).not.toHaveBeenCalled();

    expect(mocks.sendReceiptEmail).toHaveBeenCalledWith({
      recipient: client.email,
      invoiceNumber: invoice.invoiceNumber,
      pdfBuffer,
    });
  });

  it("should fail when invoice or customer data is missing", async () => {
    mocks.findReceiptDataByTxnId.mockResolvedValue(null);

    const result = await deliverPaymentReceipt(txnid);

    expect(result.sent).toBe(false);
    expect(result.error).toBe(
      "Receipt customer or invoice data not found"
    );

    expect(mocks.markReceiptFailed).toHaveBeenCalledWith(
      txnid,
      "Receipt customer or invoice data not found"
    );

    expect(mocks.sendReceiptEmail).not.toHaveBeenCalled();
  });

  it("should fail when customer email is missing", async () => {
    mocks.findReceiptDataByTxnId.mockResolvedValue({
      invoiceId: invoice,
      clientId: {
        ...client,
        email: null,
      },
    });

    const result = await deliverPaymentReceipt(txnid);

    expect(result.sent).toBe(false);
    expect(result.error).toBe(
      "Customer email address is missing"
    );

    expect(mocks.markReceiptFailed).toHaveBeenCalledWith(
      txnid,
      "Customer email address is missing"
    );

    expect(mocks.sendReceiptEmail).not.toHaveBeenCalled();
  });

  it("should mark receipt failed when email sending fails", async () => {
    mocks.sendReceiptEmail.mockRejectedValue(
      new Error("SMTP connection failed")
    );

    const result = await deliverPaymentReceipt(txnid);

    expect(result).toEqual({
      sent: false,
      error: "SMTP connection failed",
    });

    expect(mocks.markReceiptFailed).toHaveBeenCalledWith(
      txnid,
      "SMTP connection failed"
    );

    expect(mocks.markReceiptSent).not.toHaveBeenCalled();
  });

  it("should fail when receipt storage reference cannot be saved", async () => {
    mocks.setReceiptFileId.mockResolvedValue(null);

    const result = await deliverPaymentReceipt(txnid);

    expect(result).toEqual({
      sent: false,
      error: "Could not save receipt storage reference",
    });

    expect(mocks.markReceiptFailed).toHaveBeenCalled();
    expect(mocks.sendReceiptEmail).not.toHaveBeenCalled();
  });

  it("should handle receipt PDF generation failure", async () => {
    mocks.generateReceiptPdf.mockRejectedValue(
      new Error("PDF generation failed")
    );

    const result = await deliverPaymentReceipt(txnid);

    expect(result).toEqual({
      sent: false,
      error: "PDF generation failed",
    });

    expect(mocks.markReceiptFailed).toHaveBeenCalledWith(
      txnid,
      "PDF generation failed"
    );

    expect(mocks.sendReceiptEmail).not.toHaveBeenCalled();
  });
});
