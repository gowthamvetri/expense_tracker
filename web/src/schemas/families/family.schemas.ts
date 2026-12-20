import { z } from 'zod';

export const createFamilySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Family name must be at least 2 characters')
    .max(60, 'Family name must be at most 60 characters'),
  googleScriptUrl: z
    .string()
    .trim()
    .url('Enter a valid Google Apps Script Web App URL')
    .optional()
    .or(z.literal('')),
  googleSheetsSecret: z
    .string()
    .trim()
    .max(256, 'Secret is too long')
    .optional()
    .or(z.literal('')),
});

export type CreateFamilyFormValues = z.infer<typeof createFamilySchema>;

export const joinFamilySchema = z.object({
  code: z
    .string()
    .trim()
    .min(6, 'Enter a valid invitation code')
    .max(32, 'Invitation code is too long'),
});

export type JoinFamilyFormValues = z.infer<typeof joinFamilySchema>;

export const createInvitationSchema = z.object({
  expiresInHours: z.coerce.number().int().min(1).max(720).default(168),
  maxUses: z.coerce.number().int().min(1).max(20).default(1),
});

export type CreateInvitationFormValues = z.infer<typeof createInvitationSchema>;
