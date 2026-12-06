import { z } from "zod";

export const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,30}$/);
export const optionalEmailSchema = z.string().trim().toLowerCase().email().max(254);
export function usernameEmail(username: string) {
  return `${usernameSchema.parse(username)}@accounts.menutap.invalid`;
}
// Sign-up keeps the real address when the person gives one, so the account can also be opened with that email.
export function accountEmailFor(username: string, email?: string | null) {
  const trimmed = (email ?? "").trim();
  return trimmed ? optionalEmailSchema.parse(trimmed) : usernameEmail(username);
}
export function realAccountEmail(email?: string | null) {
  return email && !email.toLowerCase().endsWith("@accounts.menutap.invalid") ? email : undefined;
}
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  password: z.string().min(8).max(128),
  confirmation: z.string(),
}).refine((v) => v.password === v.confirmation, { path: ["confirmation"] });