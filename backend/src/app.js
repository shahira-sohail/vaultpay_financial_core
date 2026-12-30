import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import pino from "pino";
import pinoHttp from "pino-http";

import env from "./config/environment.js";
import authRoutes from "./routes/authRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import errorHandler from "./middleware/errorHandler.js";
import payuRoutes from "./routes/payuRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

const app = express();

const logger = pino({
  level: env.LOG_LEVEL,
  redact: [
    "req.headers.authorization",
    "req.headers.cookie",
  ],
});

app.use(helmet());

app.use(
  cors({
    origin: env.CLIENT_URL,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(pinoHttp({ logger }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use("/api", apiLimiter);

// PayU sends callback and webhook data as URL-encoded form fields.
app.use(express.urlencoded({
  extended: false,
  limit: "10kb",
}));

// JSON parser for normal API requests.
app.use(express.json({ limit: "10kb" }));

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "VaultPay API is running",
  });
});

app.use("/api/invoices", invoiceRoutes);
app.use("/api/payments/payu", payuRoutes);

app.use(errorHandler);

export default app;