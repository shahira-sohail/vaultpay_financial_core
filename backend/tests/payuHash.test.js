
import { describe, it, expect } from "vitest";
import crypto from "node:crypto";
import payu from "../src/config/payu.js";
import {
  generatePayURequestHash,
  generatePayUVerifyHash,
  verifyPayUResponseHash,
} from "../src/utils/payuHash.js";

const sha512 = (value) =>
  crypto.createHash("sha512").update(value, "utf8").digest("hex");

const validResponse = {
  key: payu.key,
  txnid: "TXN-TEST-001",
  amount: "150.00",
  productinfo: "VaultPay Invoice INV-001",
  firstname: "Test Client",
  email: "client@example.com",
  status: "success",
  udf1: "invoice-001",
  udf2: "",
  udf3: "",
  udf4: "",
  udf5: "",
};

const createValidResponse = () => {
  const {
    key,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    status,
    udf1,
    udf2,
    udf3,
    udf4,
    udf5,
  } = validResponse;

  const reverseHashString = [
    payu.salt,
    status,
    "",
    "",
    "",
    "",
    "",
    udf5,
    udf4,
    udf3,
    udf2,
    udf1,
    email,
    firstname,
    productinfo,
    amount,
    txnid,
    key,
  ].join("|");

  return {
    ...validResponse,
    hash: sha512(reverseHashString),
  };
};

describe("PayU hash utility", () => {
  it("generates a SHA-512 request hash", () => {
    const hash = generatePayURequestHash({
      txnid: "TXN-TEST-001",
      amount: "150.00",
      productinfo: "VaultPay Invoice INV-001",
      firstname: "Test Client",
      email: "client@example.com",
      udf1: "invoice-001",
    });

    expect(hash).toMatch(/^[a-f0-9]{128}$/);
  });

  it("verifies a valid PayU response hash", () => {
    expect(verifyPayUResponseHash(createValidResponse())).toBe(true);
  });

  it("rejects a response with an incorrect hash", () => {
    const response = createValidResponse();
    response.hash = "a".repeat(128);

    expect(verifyPayUResponseHash(response)).toBe(false);
  });

  it("rejects a response with a different merchant key", () => {
    const response = createValidResponse();
    response.key = "incorrect-merchant-key";

    expect(verifyPayUResponseHash(response)).toBe(false);
  });

  it("rejects a response with missing required fields", () => {
    const response = createValidResponse();
    delete response.txnid;

    expect(verifyPayUResponseHash(response)).toBe(false);
  });

  it("rejects a response when payment details are modified", () => {
    const response = createValidResponse();
    response.amount = "999.00";

    expect(verifyPayUResponseHash(response)).toBe(false);
  });

  it("generates the correct Verify Payment API hash", () => {
    const txnid = "TXN-TEST-001";

    const expectedHash = sha512(
      `${payu.key}|verify_payment|${txnid}|${payu.salt}`
    );

    expect(generatePayUVerifyHash(txnid)).toBe(expectedHash);
  });

  it("rejects a response containing a malformed hash", () => {
    const response = createValidResponse();
    response.hash = "not-a-valid-sha512-hash";

    expect(verifyPayUResponseHash(response)).toBe(false);
  });

  it("rejects null or missing response data without throwing", () => {
    expect(verifyPayUResponseHash(null)).toBe(false);
    expect(verifyPayUResponseHash(undefined)).toBe(false);
  });

  it("rejects array response data", () => {
    expect(verifyPayUResponseHash([])).toBe(false);
  });

  it("rejects non-string UDF fields", () => {
    const response = createValidResponse();
    response.udf1 = 123;

    expect(verifyPayUResponseHash(response)).toBe(false);
  });

  it("rejects a non-string status", () => {
    const response = createValidResponse();
    response.status = 1;

    expect(verifyPayUResponseHash(response)).toBe(false);
  });
});
