import nodemailer from "nodemailer";
import env from "../config/environment.js";

export const sendReceiptEmail = async ({
  recipient,
  invoiceNumber,
  pdfBuffer,
}) => {
  if (!env.SMTP_USER || !env.SMTP_APP_PASSWORD) {
    throw new Error("SMTP credentials are not configured");
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_APP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: env.SMTP_FROM || env.SMTP_USER,
    to: recipient,
    subject: `Payment Receipt - ${invoiceNumber}`,
    text:
      `Dear Customer,\n\n` +
      `Your payment for invoice ${invoiceNumber} has been verified successfully.\n` +
      `Please find your PDF payment receipt attached.\n\n` +
      `Regards,\nNexus Corporate Services`,
    attachments: [
      {
        filename: `receipt-${invoiceNumber}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });
};