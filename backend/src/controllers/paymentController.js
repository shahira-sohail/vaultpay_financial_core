import { createInvoicePayment } from "../services/paymentService.js";

export const createPayUCheckout = async (req, res, next) => {
  try {
    const payment = await createInvoicePayment(
      req.validated.params.id,
      req.user,
      req.validated.body.phone
    );

    res.status(201).json({
      success: true,
      message: "PayU checkout created successfully",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};