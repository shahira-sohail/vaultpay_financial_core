import env from "./environment.js";

const payu = {
  key: env.PAYU_KEY,
  salt: env.PAYU_SALT,
  checkoutUrl: `${env.PAYU_BASE_URL}/_payment`,
  verifyUrl: env.PAYU_VERIFY_URL,
};

export default payu;
