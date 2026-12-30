import mongoose from "mongoose";

const paymentAttemptSchema = new mongoose.Schema(
  {
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      required: true,
      index: true,
    },
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    txnid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 40,
    },
    amountMinor: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Amount must be a safe integer",
      },
    },
    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
      required: true,
    },
    status: {
      type: String,
      enum: [
        "PENDING",
        "SUCCESS",
        "FAILED",
        "CANCELLED",
        "REQUIRES_REVIEW",
      ],
      default: "PENDING",
      required: true,
    },
    mihpayid: {
      type: String,
      trim: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    failureReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    receiptStatus: {
      type: String,
      enum: [
        "NOT_READY",
        "PENDING",
        "SENDING",
        "SENT",
        "FAILED",
      ],
      default: "NOT_READY",
      required: true,
    },
    receiptFileId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    receiptLeaseUntil: {
      type: Date,
      default: null,
    },
    receiptSentAt: {
      type: Date,
      default: null,
    },
    receiptLastError: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

paymentAttemptSchema.index({
  invoiceId: 1,
  createdAt: -1,
});

paymentAttemptSchema.index(
  { mihpayid: 1 },
  {
    unique: true,
    partialFilterExpression: {
      mihpayid: { $type: "string" },
    },
  }
);

const PaymentAttempt = mongoose.model(
  "PaymentAttempt",
  paymentAttemptSchema
);

export default PaymentAttempt;