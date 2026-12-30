
import crypto from "node:crypto";
import payu from "../config/payu.js";

const sha512 = (value) =>
  crypto.createHash("sha512").update(value, "utf8").digest("hex");

export const generatePayURequestHash = ({
  txnid,
  amount,
  productinfo,
  firstname,
  email,
  udf1 = "",
  udf2 = "",
  udf3 = "",
  udf4 = "",
  udf5 = "",
}) => {
  const hashString = [
    payu.key,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    udf1,
    udf2,
    udf3,
    udf4,
    udf5,
    "",
    "",
    "",
    "",
    "",
    payu.salt,
  ].join("|");

  return sha512(hashString);
};

export const verifyPayUResponseHash = (response) => {
  if (
    !response ||
    typeof response !== "object" ||
    Array.isArray(response)
  ) {
    return false;
  }

  const {
    key,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    status,
    hash,
    additionalCharges,
    udf1 = "",
    udf2 = "",
    udf3 = "",
    udf4 = "",
    udf5 = "",
  } = response;

  if (
    typeof key !== "string" ||
    typeof txnid !== "string" ||
    typeof amount !== "string" ||
    typeof productinfo !== "string" ||
    typeof firstname !== "string" ||
    typeof email !== "string" ||
    typeof status !== "string" ||
    typeof hash !== "string" ||
    (additionalCharges !== undefined &&
      typeof additionalCharges !== "string") ||
    ![udf1, udf2, udf3, udf4, udf5].every(
      (value) => typeof value === "string"
    ) ||
    !/^[a-fA-F0-9]{128}$/.test(hash) ||
    key !== payu.key
  ) {
    return false;
  }

  const reverseHashString = [
    payu.salt,
    status,
    "",
    "",
    "",
    "",
    "",
    udf5,
    udf4,
    udf3,
    udf2,
    udf1,
    email,
    firstname,
    productinfo,
    amount,
    txnid,
    key,
  ].join("|");

  const hashInput = additionalCharges
    ? `${additionalCharges}|${reverseHashString}`
    : reverseHashString;

  const expectedHash = sha512(hashInput);

  const received = Buffer.from(hash.toLowerCase(), "hex");
  const expected = Buffer.from(expectedHash, "hex");

  if (received.length !== expected.length) {
    return false;
  }

  return crypto.timingSafeEqual(received, expected);
};


export const generatePayUVerifyHash = (txnid) => {
  const hashString = [
    payu.key,
    "verify_payment",
    txnid,
    payu.salt,
  ].join("|");

  return sha512(hashString);
};
