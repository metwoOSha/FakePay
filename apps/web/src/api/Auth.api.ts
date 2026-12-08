import type {
    EmailValues,
    ForgotValues,
    LoginValues,
    PasswordValues,
    ProfileValues,
    ResetValues,
    SignupValues,
} from '@/schemas/auth.schema';
import type { User } from '@/types/user.types';
import { get, patch, post } from './http';

/** Who is logged in, or null for a visitor */
export const getSession = () => get<{ user: User | null }>('/auth/session');
export const login = (values: LoginValues) => post<User>('/auth/login', values);
export const signup = (values: SignupValues) => post<User>('/auth/signup', values);
export const logout = () => post<void>('/auth/logout');
export const forgotPassword = (values: ForgotValues) => post<void>('/auth/forgot-password', values);
export const resetPassword = (values: ResetValues & { token: string }) =>
    post<User>('/auth/reset-password', { token: values.token, password: values.password });

export const updateProfile = (values: ProfileValues) => patch<User>('/auth/profile', values);
export const changeEmail = (values: EmailValues) => patch<User>('/auth/email', values);
export const changePassword = (values: PasswordValues) => patch<void>('/auth/password', values);
