import { z } from "zod";

export const createAdminInvoiceSchema = z.object({
  clientEmail: z.string().trim().email().max(254).transform((value) =>
    value.toLowerCase()
  ),
  description: z.string().trim().min(5).max(1000),
  amount: z.coerce.number().finite().min(5000).max(50000),
}).strict();