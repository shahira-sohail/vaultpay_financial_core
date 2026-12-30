import { Router } from "express";

import { ROLES } from "../constants/roles.js";
import authenticate from "../middleware/authenticate.js";
import authorizeRole from "../middleware/authorizeRole.js";

import {
  createAdminInvoice,
  getAdminInvoices,
} from "../controllers/adminInvoiceController.js";

import { createAdminInvoiceSchema } from "../validators/adminInvoiceValidator.js";

const router = Router();

router.use(authenticate, authorizeRole(ROLES.ADMIN));

router.get("/invoices", getAdminInvoices);

router.post("/invoices", (req, res, next) => {
  const result = createAdminInvoiceSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid invoice details.",
      errors: result.error.issues,
    });
  }

  req.body = result.data;
  return next();
}, createAdminInvoice);

export default router;