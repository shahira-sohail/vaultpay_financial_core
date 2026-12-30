import payu from "../config/payu.js";
import { generatePayUVerifyHash } from "../utils/payuHash.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const verifyPayUPayment = async (txnid) => {
  if (
    typeof txnid !== "string" ||
    !/^VP[a-f0-9]{32}$/.test(txnid)
  ) {
    throw createError("Invalid payment transaction ID", 400);
  }

  const hash = generatePayUVerifyHash(txnid);

  const formData = new URLSearchParams({
    key: payu.key,
    command: "verify_payment",
    var1: txnid,
    hash,
  });

  let response;

  try {
    response = await fetch(payu.verifyUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData,
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw createError(
      "Unable to contact PayU verification service",
      502
    );
  }

  if (!response.ok) {
    throw createError(
      "PayU verification request failed",
      502
    );
  }

  let result;

  try {
    result = await response.json();
  } catch {
    throw createError(
      "Invalid response from PayU verification service",
      502
    );
  }

  if (
    !result ||
    typeof result !== "object" ||
    Array.isArray(result) ||
    result.status !== 1 ||
    !result.transaction_details ||
    typeof result.transaction_details !== "object" ||
    Array.isArray(result.transaction_details)
  ) {
    throw createError(
      "PayU could not verify this transaction",
      502
    );
  }

  const transaction = result.transaction_details[txnid];

  if (
    !transaction ||
    typeof transaction !== "object" ||
    Array.isArray(transaction)
  ) {
    throw createError(
      "Transaction details not found at PayU",
      404
    );
  }

  return transaction;
};
