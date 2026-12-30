import Invoice from "../models/Invoice.js";

export const findInvoicesByClient = (clientId) => {
  return Invoice.find({ clientId }).sort({ createdAt: -1 }).lean();
};

export const findInvoiceById = (invoiceId) => {
  return Invoice.findById(invoiceId).lean();
};

export const findAllInvoices = () => {
  return Invoice.find({})
    .sort({ createdAt: -1 })
    .populate({
      path: "clientId",
      select: "name email",
    })
    .lean();
};

export const createInvoice = (invoiceData) => {
  return Invoice.create(invoiceData);
};

// Find an invoice inside a MongoDB transaction.
export const findInvoiceForWebhook = (invoiceId, session) => {
  return Invoice.findById(invoiceId).session(session).lean();
};

// Only the authenticated invoice owner can initiate payment.
export const findPayableInvoice = (invoiceId, clientId) => {
  return Invoice.findOne({
    _id: invoiceId,
    clientId,
    status: "UNPAID",
    currency: "INR",
  }).lean();
};

// Mark an invoice paid only when it is still unpaid.
export const markInvoiceAsPaid = async ({ invoiceId }, session) => {
  return Invoice.findOneAndUpdate(
    {
      _id: invoiceId,
      status: "UNPAID",
      currency: "INR",
    },
    {
      $set: {
        status: "PAID",
        paidAt: new Date(),
      },
    },
    {
      new: true,
      session,
    }
  ).lean();
};