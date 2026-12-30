import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockGenerateHash } = vi.hoisted(() => ({
  mockGenerateHash: vi.fn(() => "test-verification-hash"),
}));

vi.mock("../src/config/payu.js", () => ({
  default: {
    key: "test-payu-key",
    verifyUrl: "https://test.payu.in/merchant/postservice.php?form=2",
  },
}));

vi.mock("../src/utils/payuHash.js", () => ({
  generatePayUVerifyHash: mockGenerateHash,
}));

import { verifyPayUPayment } from "../src/services/payuVerificationService.js";
const txnid = `VP${"a".repeat(32)}`;

const validTransaction = {
  txnid,
  mihpayid: "123456789",
  status: "success",
  amount: "150.00",
};

const successfulResponse = () => ({
  ok: true,
  json: vi.fn().mockResolvedValue({
    status: 1,
    transaction_details: {
      [txnid]: validTransaction,
    },
  }),
});

describe("PayU Verification Service", () => {
  let mockFetch;

  beforeEach(() => {
    mockFetch = vi.fn();
    mockGenerateHash.mockClear();
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("rejects an invalid transaction ID", async () => {
    await expect(
      verifyPayUPayment("invalid-id")
    ).rejects.toMatchObject({ statusCode: 400 });

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("generates the verification hash", async () => {
    mockFetch.mockResolvedValue(successfulResponse());

    await verifyPayUPayment(txnid);

    expect(mockGenerateHash).toHaveBeenCalledWith(txnid);
  });

  it("sends a valid verification request to PayU", async () => {
    mockFetch.mockResolvedValue(successfulResponse());

    await verifyPayUPayment(txnid);

    expect(mockFetch).toHaveBeenCalledOnce();

    const [url, options] = mockFetch.mock.calls[0];

    expect(url).toBe(
      "https://test.payu.in/merchant/postservice.php?form=2"
    );

    expect(options.method).toBe("POST");

    expect(options.headers["Content-Type"]).toBe(
      "application/x-www-form-urlencoded"
    );

    const body = new URLSearchParams(options.body);

    expect(body.get("key")).toBe("test-payu-key");
    expect(body.get("command")).toBe("verify_payment");
    expect(body.get("var1")).toBe(txnid);
    expect(body.get("hash")).toBe("test-verification-hash");
  });

  it("returns verified transaction details", async () => {
    mockFetch.mockResolvedValue(successfulResponse());

    const result = await verifyPayUPayment(txnid);

    expect(result).toEqual(validTransaction);
  });

  it("handles PayU network failures", async () => {
    mockFetch.mockRejectedValue(new Error("Network failure"));

    await expect(
      verifyPayUPayment(txnid)
    ).rejects.toMatchObject({ statusCode: 502 });
  });

  it("rejects unsuccessful HTTP responses", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
    });

    await expect(
      verifyPayUPayment(txnid)
    ).rejects.toMatchObject({ statusCode: 502 });
  });

  it("rejects invalid JSON responses", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: vi.fn().mockRejectedValue(new Error("Invalid JSON")),
    });

    await expect(
      verifyPayUPayment(txnid)
    ).rejects.toMatchObject({ statusCode: 502 });
  });

  it("rejects unsuccessful PayU verification status", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        status: 0,
        transaction_details: {
          [txnid]: validTransaction,
        },
      }),
    });

    await expect(
      verifyPayUPayment(txnid)
    ).rejects.toMatchObject({ statusCode: 502 });
  });

  it("rejects missing transaction details", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        status: 1,
      }),
    });

    await expect(
      verifyPayUPayment(txnid)
    ).rejects.toMatchObject({ statusCode: 502 });
  });

  it("rejects missing details for the requested transaction ID", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        status: 1,
        transaction_details: {},
      }),
    });

    await expect(
      verifyPayUPayment(txnid)
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
