import {
  claimReceiptDelivery,
  findReceiptDataByTxnId,
  setReceiptFileId,
  markReceiptSent,
  markReceiptFailed,
} from "../repositories/paymentAttemptRepository.js";

import { generateReceiptPdf } from "./receiptPdfService.js";
import {
  storeReceiptPdf,
  readReceiptPdf,
} from "./receiptStorageService.js";
import { sendReceiptEmail } from "./emailService.js";

export const deliverPaymentReceipt = async (txnid) => {
  const claimedAttempt = await claimReceiptDelivery(txnid);

  if (!claimedAttempt) {
    return { skipped: true };
  }

  try {
    const data = await findReceiptDataByTxnId(txnid);

    if (!data || !data.invoiceId || !data.clientId) {
      throw new Error("Receipt customer or invoice data not found");
    }

    const invoice = data.invoiceId;
    const client = data.clientId;

    if (!client.email) {
      throw new Error("Customer email address is missing");
    }

    let pdfBuffer;

    if (claimedAttempt.receiptFileId) {
      pdfBuffer = await readReceiptPdf(
        claimedAttempt.receiptFileId
      );
    } else {
      pdfBuffer = await generateReceiptPdf({
        invoice,
        client,
        attempt: claimedAttempt,
      });

      const fileId = await storeReceiptPdf(pdfBuffer, {
        txnid,
        invoiceId: String(invoice._id),
        clientId: String(client._id),
      });

      const updatedAttempt = await setReceiptFileId(
        txnid,
        fileId
      );

      if (!updatedAttempt) {
        throw new Error("Could not save receipt storage reference");
      }
    }

    await sendReceiptEmail({
      recipient: client.email,
      invoiceNumber: invoice.invoiceNumber,
      pdfBuffer,
    });

    await markReceiptSent(txnid);

    return { sent: true };
  } catch (error) {
    try {
      await markReceiptFailed(
        txnid,
        error.message || "Receipt delivery failed"
      );
    } catch {
      // A stale SENDING lease can be recovered on a later callback.
    }

    return {
      sent: false,
      error: error.message || "Receipt delivery failed",
    };
  }
};