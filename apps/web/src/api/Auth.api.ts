import type { ForgotValues, LoginValues, ResetValues, SignupValues } from '@/schemas/auth.schema';
import type { User } from '@/types/user.types';
import { get, post } from './http';

export const getMe = () => get<User>('/auth/me');
export const login = (values: LoginValues) => post<User>('/auth/login', values);
export const signup = (values: SignupValues) => post<User>('/auth/signup', values);
export const logout = () => post<void>('/auth/logout');
export const forgotPassword = (values: ForgotValues) => post<void>('/auth/forgot-password', values);
export const resetPassword = (values: ResetValues & { token: string }) =>
    post<User>('/auth/reset-password', { token: values.token, password: values.password });
