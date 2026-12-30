import {
  getClientInvoices,
  getClientInvoiceById,
} from "../services/invoiceService.js";

export const getInvoices = async (req, res, next) => {
  try {
    const invoices = await getClientInvoices(req.user.id);

    res.status(200).json({
      success: true,
      data: invoices,
    });
  } catch (error) {
    next(error);
  }
};

export const getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await getClientInvoiceById(
      req.validated.params.id,
      req.user.id
    );

    res.status(200).json({
      success: true,
      data: invoice,
    });
  } catch (error) {
    next(error);
  }
};