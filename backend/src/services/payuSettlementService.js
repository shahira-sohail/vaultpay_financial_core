import mongoose from "mongoose";
import { verifyPayUPayment } from "./payuVerificationService.js";
import { verifyPayUResponseHash } from "../utils/payuHash.js";

import {
  findPaymentAttemptByTxnId,
  markPaymentAttemptSuccessful,
  markPaymentAttemptFailed,
  markPaymentAttemptRequiresReview,
} from "../repositories/paymentAttemptRepository.js";

import {
  findInvoiceForWebhook,
  markInvoiceAsPaid,
} from "../repositories/invoiceRepository.js";

import { deliverPaymentReceipt } from "./receiptDeliveryService.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const formatINRAmount = (amountMinor) =>
  (amountMinor / 100).toFixed(2);

const normalizeStatus = (value) =>
  typeof value === "string" ? value.toLowerCase() : "";

const isCancellation = (transaction) => {
  const unmapped = normalizeStatus(transaction.unmappedstatus);

  return [
    "usercancelled",
    "user_cancelled",
    "cancelled",
    "canceled",
  ].includes(unmapped);
};

export const settlePayUPayment = async (callbackData) => {
  if (!verifyPayUResponseHash(callbackData)) {
    throw createError("Invalid PayU response hash", 400);
  }

  const { txnid, amount, udf1, mihpayid, status } = callbackData;
  const callbackStatus = normalizeStatus(status);

  if (!["success", "failure", "pending"].includes(callbackStatus)) {
    throw createError("Unsupported PayU payment status", 400);
  }

  const attempt = await findPaymentAttemptByTxnId(txnid);

  if (!attempt) {
    throw createError("Payment attempt not found", 404);
  }

  if (
    amount !== formatINRAmount(attempt.amountMinor) ||
    udf1 !== attempt.invoiceId.toString()
  ) {
    throw createError(
      "Payment details do not match our records",
      400
    );
  }

  const transaction = await verifyPayUPayment(txnid);
  const verifiedStatus = normalizeStatus(transaction.status);

  if (
    transaction.txnid !== txnid ||
    transaction.amt !== formatINRAmount(attempt.amountMinor)
  ) {
    throw createError(
      "PayU transaction details do not match our records",
      400
    );
  }

  if (
    mihpayid &&
    transaction.mihpayid &&
    String(mihpayid) !== String(transaction.mihpayid)
  ) {
    throw createError(
      "PayU payment reference does not match",
      400
    );
  }

  if (verifiedStatus === "pending" && callbackStatus === "pending") {
    return { pending: true };
  }

  if (verifiedStatus === "failure") {
    if (callbackStatus !== "failure") {
      throw createError(
        "Callback status does not match PayU verification",
        409
      );
    }

    if (
      attempt.status === "FAILED" ||
      attempt.status === "CANCELLED"
    ) {
      return { alreadyProcessed: true };
    }

    if (attempt.status !== "PENDING") {
      throw createError(
        "Payment attempt is no longer pending",
        409
      );
    }

    const cancelled = isCancellation(transaction);

    const updatedAttempt = await markPaymentAttemptFailed({
      txnid,
      status: cancelled ? "CANCELLED" : "FAILED",
      failureReason: cancelled
        ? "Payment was cancelled by the customer"
        : "PayU reported payment failure",
    });

    if (!updatedAttempt) {
      throw createError(
        "Payment failure could not be recorded",
        409
      );
    }

    return {
      alreadyProcessed: false,
      failed: true,
      cancelled,
    };
  }

  if (verifiedStatus !== "success" || callbackStatus !== "success") {
    throw createError(
      "Callback status does not match PayU verification",
      409
    );
  }

  if (
    typeof transaction.mihpayid !== "string" ||
    !transaction.mihpayid.trim()
  ) {
    throw createError("PayU payment reference is missing", 502);
  }

  const verifiedMihpayid = transaction.mihpayid;

  if (
    mihpayid &&
    String(mihpayid) !== String(verifiedMihpayid)
  ) {
    throw createError(
      "PayU payment reference does not match",
      400
    );
  }

  const session = await mongoose.startSession();
  let outcome = null;

  try {
    await session.withTransaction(async () => {
      const currentAttempt = await findPaymentAttemptByTxnId(
        txnid,
        session
      );

      if (!currentAttempt) {
        throw createError("Payment attempt not found", 404);
      }

      if (
        currentAttempt.status === "SUCCESS" ||
        currentAttempt.status === "REQUIRES_REVIEW"
      ) {
        if (
          String(currentAttempt.mihpayid) ===
          String(verifiedMihpayid)
        ) {
          outcome = { alreadyProcessed: true };
          return;
        }

        throw createError(
          "Conflicting successful payment reference",
          409
        );
      }

      const invoice = await findInvoiceForWebhook(
        currentAttempt.invoiceId,
        session
      );

      if (!invoice) {
        throw createError("Invoice not found", 404);
      }

      if (
        invoice.clientId.toString() !==
          currentAttempt.clientId.toString() ||
        invoice.amountMinor !== currentAttempt.amountMinor ||
        invoice.currency !== "INR"
      ) {
        throw createError(
          "Invoice does not match the original payment attempt",
          409
        );
      }

      if (
        currentAttempt.status === "FAILED" ||
        currentAttempt.status === "CANCELLED"
      ) {
        const reviewAttempt =
          await markPaymentAttemptRequiresReview(
            {
              txnid,
              mihpayid: verifiedMihpayid,
              failureReason:
                `PayU verified a successful capture after this attempt ` +
                `was previously ${currentAttempt.status}. ` +
                "Manual reconciliation required.",
            },
            session
          );

        if (!reviewAttempt) {
          throw createError(
            "Captured payment could not be recorded for review",
            409
          );
        }

        outcome = { requiresReview: true };
        return;
      }

      if (currentAttempt.status !== "PENDING") {
        throw createError(
          "Payment attempt is no longer pending",
          409
        );
      }

      if (invoice.status !== "UNPAID") {
        const reviewAttempt =
          await markPaymentAttemptRequiresReview(
            {
              txnid,
              mihpayid: verifiedMihpayid,
              failureReason:
                `PayU captured payment but invoice status was ` +
                `${invoice.status}. Manual reconciliation required.`,
            },
            session
          );

        if (!reviewAttempt) {
          throw createError(
            "Captured payment could not be recorded for review",
            409
          );
        }

        outcome = { requiresReview: true };
        return;
      }

      const updatedAttempt =
        await markPaymentAttemptSuccessful(
          {
            txnid,
            mihpayid: verifiedMihpayid,
          },
          session
        );

      if (!updatedAttempt) {
        throw createError(
          "Payment attempt could not be updated",
          409
        );
      }

      const updatedInvoice = await markInvoiceAsPaid(
        { invoiceId: currentAttempt.invoiceId },
        session
      );

      if (!updatedInvoice) {
        throw createError(
          "Invoice could not be marked as paid",
          409
        );
      }

      outcome = { alreadyProcessed: false };
    });
  } finally {
    await session.endSession();
  }

  if (!outcome) {
    throw createError(
      "Payment settlement was unsuccessful",
      409
    );
  }

  // Receipt delivery happens only after the payment transaction commits.
  // Its failure must never reverse or invalidate a successful payment.
  if (!outcome.requiresReview) {
    await deliverPaymentReceipt(txnid);
  }

  return outcome;
};