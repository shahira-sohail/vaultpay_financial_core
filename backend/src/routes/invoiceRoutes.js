import { Router } from "express";

import authenticate from "../middleware/authenticate.js";
import authorizeRole from "../middleware/authorizeRole.js";
import { ROLES } from "../constants/roles.js";
import validateRequest from "../middleware/validateRequest.js";

import { invoiceIdSchema } from "../validators/invoiceValidator.js";
import { paymentInitiationSchema } from "../validators/paymentValidator.js";

import {
  getInvoices,
  getInvoiceById,
} from "../controllers/invoiceController.js";

import {
  createPayUCheckout,
} from "../controllers/paymentController.js";

const router = Router();

// Every invoice route requires an authenticated CLIENT.
router.use(authenticate, authorizeRole(ROLES.CLIENT));

router.get("/", getInvoices);

router.get(
  "/:id",
  validateRequest(invoiceIdSchema),
  getInvoiceById
);

router.post(
  "/:id/payment",
  validateRequest(paymentInitiationSchema),
  createPayUCheckout
);

export default router;