import { randomUUID } from "node:crypto";

import payu from "../config/payu.js";
import env from "../config/environment.js";

import {
  findPayableInvoice,
} from "../repositories/invoiceRepository.js";

import {
  createPaymentAttempt,
} from "../repositories/paymentAttemptRepository.js";

import {
  generatePayURequestHash,
} from "../utils/payuHash.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const formatINRAmount = (amountMinor) => {
  return (amountMinor / 100).toFixed(2);
};

export const createInvoicePayment = async (
  invoiceId,
  client,
  phone
) => {
  const invoice = await findPayableInvoice(
    invoiceId,
    client.id
  );

  if (!invoice) {
    throw createError("Payable invoice not found", 404);
  }

  const txnid = `VP${randomUUID().replaceAll("-", "")}`;

  const amount = formatINRAmount(invoice.amountMinor);

  const productinfo = `VaultPay Invoice ${invoice.invoiceNumber}`;

  const firstname = client.name.trim().slice(0, 100);

  const email = client.email;

  const udf1 = invoice._id.toString();

  const hash = generatePayURequestHash({
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    udf1,
  });

  await createPaymentAttempt({
    invoiceId: invoice._id,
    clientId: client.id,
    txnid,
    amountMinor: invoice.amountMinor,
    currency: "INR",
  });

  return {
    checkoutUrl: payu.checkoutUrl,
    params: {
      key: payu.key,
      txnid,
      amount,
      productinfo,
      firstname,
      email,
      phone,
      surl: `${env.BACKEND_URL}/api/payments/payu/callback`,
      furl: `${env.BACKEND_URL}/api/payments/payu/callback`,
      udf1,
      udf2: "",
      udf3: "",
      udf4: "",
      udf5: "",
      hash,
    },
  };
};