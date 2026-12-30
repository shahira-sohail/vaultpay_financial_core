import PaymentAttempt from "../models/PaymentAttempt.js";

const FAILURE_STATUSES = ["FAILED", "CANCELLED"];
const REVIEWABLE_STATUSES = ["PENDING", "FAILED", "CANCELLED"];

export const createPaymentAttempt = async (attempt) => {
  return PaymentAttempt.create(attempt);
};

export const findPaymentAttemptByTxnId = (txnid, session) => {
  let query = PaymentAttempt.findOne({ txnid });

  if (session) {
    query = query.session(session);
  }

  return query.lean();
};

export const markPaymentAttemptSuccessful = async (
  { txnid, mihpayid },
  session
) => {
  return PaymentAttempt.findOneAndUpdate(
    {
      txnid,
      status: "PENDING",
      $or: [
        { mihpayid: { $exists: false } },
        { mihpayid },
      ],
    },
    {
      $set: {
        status: "SUCCESS",
        mihpayid,
        verifiedAt: new Date(),
        receiptStatus: "PENDING",
        receiptLastError: null,
      },
    },
    {
      new: true,
      session,
    }
  ).lean();
};

export const markPaymentAttemptFailed = async (
  { txnid, failureReason, status = "FAILED" },
  session
) => {
  if (!FAILURE_STATUSES.includes(status)) {
    throw new Error("Invalid payment failure status");
  }

  return PaymentAttempt.findOneAndUpdate(
    {
      txnid,
      status: "PENDING",
    },
    {
      $set: {
        status,
        failureReason,
        verifiedAt: new Date(),
      },
    },
    {
      new: true,
      session,
    }
  ).lean();
};

export const markPaymentAttemptRequiresReview = async (
  { txnid, mihpayid, failureReason },
  session
) => {
  return PaymentAttempt.findOneAndUpdate(
    {
      txnid,
      status: { $in: REVIEWABLE_STATUSES },
      $or: [
        { mihpayid: { $exists: false } },
        { mihpayid },
      ],
    },
    {
      $set: {
        status: "REQUIRES_REVIEW",
        mihpayid,
        failureReason,
        verifiedAt: new Date(),
      },
    },
    {
      new: true,
      session,
    }
  ).lean();
};

// Atomically claim receipt delivery so concurrent callbacks
// cannot normally send the same receipt simultaneously.
export const claimReceiptDelivery = async (txnid) => {
  const now = new Date();
  const leaseUntil = new Date(now.getTime() + 5 * 60 * 1000);

  return PaymentAttempt.findOneAndUpdate(
    {
      txnid,
      status: "SUCCESS",
      $or: [
        {
          receiptStatus: {
            $in: ["NOT_READY", "PENDING", "FAILED"],
          },
        },
        {
          receiptStatus: { $exists: false },
        },
        {
          receiptStatus: "SENDING",
          receiptLeaseUntil: { $lt: now },
        },
      ],
    },
    {
      $set: {
        receiptStatus: "SENDING",
        receiptLeaseUntil: leaseUntil,
      },
      $unset: {
        receiptLastError: 1,
      },
    },
    {
      new: true,
    }
  ).lean();
};

export const findReceiptDataByTxnId = (txnid) => {
  return PaymentAttempt.findOne({
    txnid,
    status: "SUCCESS",
  })
    .populate({
      path: "invoiceId",
      select: "invoiceNumber description amountMinor currency paidAt",
    })
    .populate({
      path: "clientId",
      select: "name email",
    })
    .lean();
};

export const setReceiptFileId = (txnid, receiptFileId) => {
  return PaymentAttempt.findOneAndUpdate(
    {
      txnid,
      status: "SUCCESS",
      receiptStatus: "SENDING",
    },
    {
      $set: { receiptFileId },
    },
    { new: true }
  ).lean();
};

export const markReceiptSent = (txnid) => {
  return PaymentAttempt.findOneAndUpdate(
    {
      txnid,
      status: "SUCCESS",
      receiptStatus: "SENDING",
    },
    {
      $set: {
        receiptStatus: "SENT",
        receiptSentAt: new Date(),
        receiptLeaseUntil: null,
        receiptLastError: null,
      },
    },
    { new: true }
  ).lean();
};

export const markReceiptFailed = (txnid, errorMessage) => {
  return PaymentAttempt.findOneAndUpdate(
    {
      txnid,
      status: "SUCCESS",
      receiptStatus: "SENDING",
    },
    {
      $set: {
        receiptStatus: "FAILED",
        receiptLeaseUntil: null,
        receiptLastError: String(errorMessage).slice(0, 500),
      },
    },
    { new: true }
  ).lean();
};