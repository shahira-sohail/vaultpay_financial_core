import { Router } from "express";

import { handlePayUCallback } from "../controllers/payuCallbackController.js";
import { handlePayUWebhook } from "../controllers/payuWebhookController.js";

const router = Router();

// Customer's browser returns from PayU hosted checkout.
router.post("/callback", handlePayUCallback);

// PayU sends server-to-server payment notifications.
router.post("/webhook", handlePayUWebhook);

export default router;