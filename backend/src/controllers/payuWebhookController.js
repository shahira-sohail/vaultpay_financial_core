import { settlePayUPayment } from "../services/payuSettlementService.js";

export const handlePayUWebhook = async (req, res, next) => {
  try {
    const outcome = await settlePayUPayment(req.body);

    return res.status(200).json({
      success: true,
      message: "PayU notification processed",
      data: {
        pending: Boolean(outcome.pending),
        failed: Boolean(outcome.failed),
        cancelled: Boolean(outcome.cancelled),
        requiresReview: Boolean(outcome.requiresReview),
        alreadyProcessed: Boolean(outcome.alreadyProcessed),
      },
    });
  } catch (error) {
    next(error);
  }
};
