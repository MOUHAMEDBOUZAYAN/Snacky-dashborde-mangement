import { z } from "zod";

export const createCategorySauceSchema = z.object({
  name: z.string().trim().min(1, "Le nom est requis").max(100),
  sortOrder: z.coerce.number().int().min(0),
  isActive: z.boolean(),
});

export type CreateCategorySauceFormValues = z.infer<
  typeof createCategorySauceSchema
>;
