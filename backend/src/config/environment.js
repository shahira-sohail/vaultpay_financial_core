import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const environmentSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),

    PORT: z.coerce.number().int().positive().default(5000),

    CLIENT_URL: z.string().url(),

    BACKEND_URL: z.string().url(),

    MONGODB_URI: z.string().min(1),

    JWT_SECRET: z.string().min(32),

    JWT_EXPIRES_IN: z.string().default("15m"),

    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),

    PAYU_KEY: z.string().trim().min(1),

    PAYU_SALT: z.string().trim().min(1),

    PAYU_BASE_URL: z
      .enum(["https://test.payu.in", "https://secure.payu.in"])
      .default("https://test.payu.in"),

    PAYU_VERIFY_URL: z.string().url(),
    SMTP_HOST: z.string().default("smtp.gmail.com"),

    SMTP_PORT: z.coerce.number().int().positive().default(465),

    SMTP_USER: z.string().trim().optional(),

    SMTP_APP_PASSWORD: z.string().trim().optional(),

    SMTP_FROM: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV !== "production") {
      return;
    }

    if (!data.CLIENT_URL.startsWith("https://")) {
      ctx.addIssue({
        code: "custom",
        path: ["CLIENT_URL"],
        message: "Production CLIENT_URL must use HTTPS",
      });
    }

    if (!data.BACKEND_URL.startsWith("https://")) {
      ctx.addIssue({
        code: "custom",
        path: ["BACKEND_URL"],
        message: "Production BACKEND_URL must use HTTPS",
      });
    }

    if (data.PAYU_BASE_URL !== "https://secure.payu.in") {
      ctx.addIssue({
        code: "custom",
        path: ["PAYU_BASE_URL"],
        message: "Production must use the live PayU gateway",
      });
    }

    const verifyUrl = new URL(data.PAYU_VERIFY_URL);

    if (
      verifyUrl.protocol !== "https:" ||
      verifyUrl.hostname !== new URL(data.PAYU_BASE_URL).hostname
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["PAYU_VERIFY_URL"],
        message: "PayU verification URL must use the configured PayU HTTPS host",
      });
    }
  });

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid environment configuration:");
  console.error(z.treeifyError(result.error));
  process.exit(1);
}

const env = result.data;

export default env;
