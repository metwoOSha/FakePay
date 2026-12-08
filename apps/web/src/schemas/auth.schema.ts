import { z } from 'zod';

const email = z.email('Enter a valid email');
const password = z.string().min(8, 'Too short. Use at least 8 characters.');

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') });
export const signupSchema = z.object({ email, password });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ password });

export const profileSchema = z.object({ name: z.string().trim().max(80, 'Keep the name under 80 characters') });
export const emailSchema = z.object({ email, password: z.string().min(1, 'Enter your current password') });
export const passwordSchema = z.object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: password });

export type LoginValues = z.infer<typeof loginSchema>;
export type SignupValues = z.infer<typeof signupSchema>;
export type ForgotValues = z.infer<typeof forgotSchema>;
export type ResetValues = z.infer<typeof resetSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type EmailValues = z.infer<typeof emailSchema>;
export type PasswordValues = z.infer<typeof passwordSchema>;
