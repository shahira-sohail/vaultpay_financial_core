import {
  findInvoicesByClient,
  findInvoiceById,
} from "../repositories/invoiceRepository.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const getClientInvoices = async (clientId) => {
  return findInvoicesByClient(clientId);
};

export const getClientInvoiceById = async (invoiceId, clientId) => {
  const invoice = await findInvoiceById(invoiceId);

  if (!invoice) {
    throw createError("Invoice not found", 404);
  }

  if (invoice.clientId.toString() !== clientId.toString()) {
    throw createError("You are not authorized to access this invoice", 403);
  }

  return invoice;
};