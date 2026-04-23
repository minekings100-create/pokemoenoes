import { z } from "zod";

const baseFields = {
  name: z.string().trim().min(1, "Naam verplicht"),
  slug: z
    .string()
    .trim()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "Alleen lowercase, cijfers, koppeltekens"),
  set_id: z.string().uuid().nullable(),
  language: z.enum(["nl", "en", "jp", "de"]),
  description: z.string().optional().nullable(),
  is_featured: z.boolean(),
  is_preorder: z.boolean(),
  is_active: z.boolean(),
  release_date: z.string().optional().nullable(),
};

const sealedVariant = z.object({
  id: z.string().uuid().optional(),
  price_cents: z.coerce.number().int().positive(),
  compare_at_price_cents: z.coerce.number().int().positive().nullable().optional(),
  stock: z.coerce.number().int().min(0),
});

const conditionVariant = z.object({
  id: z.string().uuid().optional(),
  variant_value: z.enum(["NM", "LP", "MP", "HP"]),
  price_cents: z.coerce.number().int().positive(),
  compare_at_price_cents: z.coerce.number().int().positive().nullable().optional(),
  stock: z.coerce.number().int().min(0),
});

const gradeVariant = z.object({
  id: z.string().uuid().optional(),
  variant_value: z.string().trim().min(1),
  grading_company: z.enum(["PSA", "CGC", "BGS"]),
  cert_number: z.string().trim().nullable().optional(),
  price_cents: z.coerce.number().int().positive(),
  stock: z.coerce.number().int().min(0),
});

const chaseCardSchema = z.object({
  id: z.string().uuid().optional(),
  card_name: z.string().trim().min(1),
  variant: z.string().trim().nullable().optional(),
  psa10_price_cents: z.coerce.number().int().positive(),
  rank: z.coerce.number().int().min(1).max(99),
});

export const sealedProductSchema = z.object({
  ...baseFields,
  type: z.literal("sealed"),
  formType: z.literal("sealed"),
  variant: sealedVariant,
  chase_cards: z.array(chaseCardSchema).max(10).optional(),
});

export const rawProductSchema = z.object({
  ...baseFields,
  type: z.literal("single"),
  formType: z.literal("raw"),
  variants: z
    .array(conditionVariant)
    .min(1)
    .max(4)
    .refine(
      (arr) => new Set(arr.map((v) => v.variant_value)).size === arr.length,
      "Geen duplicate condities toegestaan",
    ),
});

export const gradedProductSchema = z.object({
  ...baseFields,
  type: z.literal("single"),
  formType: z.literal("graded"),
  variants: z.array(gradeVariant).min(1),
});

export const accessorySchema = z.object({
  ...baseFields,
  type: z.literal("accessory"),
  formType: z.literal("accessory"),
  variant: sealedVariant,
});

export const productFormSchema = z.discriminatedUnion("formType", [
  sealedProductSchema,
  rawProductSchema,
  gradedProductSchema,
  accessorySchema,
]);

export type ProductFormInput = z.infer<typeof productFormSchema>;
