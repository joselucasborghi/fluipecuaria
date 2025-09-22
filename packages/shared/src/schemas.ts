import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6)
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export const propertySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(2),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  areaHa: z.number().positive().optional().nullable()
});

export const lotSchema = z.object({
  id: z.string().uuid().optional(),
  propertyId: z.string().uuid(),
  name: z.string().min(2),
  category: z.enum(["BEZERRO", "RECRIA", "ENGORDA", "MATRIZ"]),
  headcount: z.number().int().nonnegative(),
  avgWeightKg: z.number().positive(),
  startDate: z.string(),
  status: z.enum(["ATIVO", "ENCERRADO"]).optional(),
  notes: z.string().optional().nullable()
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PropertyInput = z.infer<typeof propertySchema>;
export type LotInput = z.infer<typeof lotSchema>;
