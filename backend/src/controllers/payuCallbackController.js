import env from "../config/environment.js";
import { settlePayUPayment } from "../services/payuSettlementService.js";
import {
  findPaymentAttemptByTxnId,
} from "../repositories/paymentAttemptRepository.js";

const redirectToResult = (res, status, invoiceId) => {
  const frontendUrl = new URL(env.CLIENT_URL);

  frontendUrl.pathname = "/payment/result";
  frontendUrl.searchParams.set("status", status);

  if (invoiceId) {
    frontendUrl.searchParams.set("invoiceId", invoiceId);
  }

  return res.redirect(303, frontendUrl.toString());
};

const getExistingAttemptStatus = (attempt) => {
  switch (attempt.status) {
    case "SUCCESS":
      return "success";
    case "FAILED":
      return "failed";
    case "CANCELLED":
      return "cancelled";
    case "REQUIRES_REVIEW":
      return "review";
    default:
      return "processing";
  }
};

export const handlePayUCallback = async (req, res) => {
  try {
    const callbackData = req.body;

    if (
      !callbackData ||
      typeof callbackData.txnid !== "string"
    ) {
      return redirectToResult(res, "processing");
    }

    const attempt = await findPaymentAttemptByTxnId(
      callbackData.txnid
    );

    if (!attempt) {
      return redirectToResult(res, "processing");
    }

    const outcome = await settlePayUPayment(callbackData);

    let resultStatus;

    if (outcome.pending) {
      resultStatus = "processing";
    } else if (outcome.requiresReview) {
      resultStatus = "review";
    } else if (outcome.failed) {
      resultStatus = outcome.cancelled
        ? "cancelled"
        : "failed";
    } else if (outcome.alreadyProcessed) {
      const latestAttempt = await findPaymentAttemptByTxnId(
        callbackData.txnid
      );

      resultStatus = latestAttempt
        ? getExistingAttemptStatus(latestAttempt)
        : "processing";
    } else {
      resultStatus = "success";
    }

    return redirectToResult(
      res,
      resultStatus,
      attempt.invoiceId.toString()
    );
  } catch {
    // An unverifiable callback does not prove payment failure.
    return redirectToResult(res, "processing");
  }
};
