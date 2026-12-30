import mongoose from "mongoose";

const getReceiptBucket = () => {
  const database = mongoose.connection.db;

  if (!database) {
    throw new Error("MongoDB connection is not ready");
  }

  return new mongoose.mongo.GridFSBucket(database, {
    bucketName: "receiptFiles",
  });
};

export const storeReceiptPdf = async (buffer, metadata) => {
  const bucket = getReceiptBucket();

  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(
      `receipt-${metadata.txnid}.pdf`,
      {
        contentType: "application/pdf",
        metadata,
      }
    );

    uploadStream.on("error", reject);
    uploadStream.on("finish", () => resolve(uploadStream.id));

    uploadStream.end(buffer);
  });
};

export const readReceiptPdf = async (fileId) => {
  const bucket = getReceiptBucket();

  return new Promise((resolve, reject) => {
    const chunks = [];
    const downloadStream = bucket.openDownloadStream(
      new mongoose.Types.ObjectId(fileId)
    );

    downloadStream.on("data", (chunk) => chunks.push(chunk));
    downloadStream.on("error", reject);
    downloadStream.on("end", () => {
      resolve(Buffer.concat(chunks));
    });
  });
};