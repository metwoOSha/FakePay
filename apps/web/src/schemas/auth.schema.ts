import { z } from 'zod';

const email = z.email('Enter a valid email');
const password = z.string().min(8, 'Too short. Use at least 8 characters.');

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') });
export const signupSchema = z.object({ email, password });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ password });

export type LoginValues = z.infer<typeof loginSchema>;
export type SignupValues = z.infer<typeof signupSchema>;
export type ForgotValues = z.infer<typeof forgotSchema>;
export type ResetValues = z.infer<typeof resetSchema>;
