import { randomUUID } from "node:crypto";

import User from "../models/User.js";
import {
  createInvoice,
  findAllInvoices,
} from "../repositories/invoiceRepository.js";

export const getAllInvoices = async () => {
  return findAllInvoices();
};

export const createClientInvoice = async ({
  clientEmail,
  description,
  amount,
}) => {
  const client = await User.findOne({
    email: clientEmail,
    role: "CLIENT",
    isActive: true,
  }).select("_id name email");

  if (!client) {
    const error = new Error("Active client account not found.");
    error.statusCode = 404;
    throw error;
  }

  const amountMinor = Math.round(amount * 100);

  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    const error = new Error("Invalid invoice amount.");
    error.statusCode = 400;
    throw error;
  }

  const invoiceNumber = `NXS-${new Date().getFullYear()}-${randomUUID()
    .replaceAll("-", "")
    .slice(0, 12)
    .toUpperCase()}`;

  const invoice = await createInvoice({
    invoiceNumber,
    clientId: client._id,
    description,
    amountMinor,
    currency: "INR",
    status: "UNPAID",
  });

  return {
    ...invoice.toObject(),
    client: {
      id: client._id,
      name: client.name,
      email: client.email,
    },
  };
};