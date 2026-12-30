import {
  createClientInvoice,
  getAllInvoices,
} from "../services/adminInvoiceService.js";

export const getAdminInvoices = async (req, res, next) => {
  try {
    const invoices = await getAllInvoices();

    return res.status(200).json({
      success: true,
      data: invoices,
    });
  } catch (error) {
    return next(error);
  }
};

export const createAdminInvoice = async (req, res, next) => {
  try {
    const invoice = await createClientInvoice(req.body);

    return res.status(201).json({
      success: true,
      message: "Invoice created successfully.",
      data: invoice,
    });
  } catch (error) {
    return next(error);
  }
};