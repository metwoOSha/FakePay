import type { Page, Payment, PaymentDetails, PaymentStatus } from '@/types/payment.types';
import { get, post, query } from './http';

export type PaymentsQuery = { status?: PaymentStatus; orderReference?: string; page?: number; limit?: number };

export const getPayments = (projectId: string, params: PaymentsQuery = {}) =>
    get<Page<Payment>>(`/projects/${projectId}/payments${query(params)}`);

export const getPayment = (projectId: string, paymentId: string) => get<PaymentDetails>(`/projects/${projectId}/payments/${paymentId}`);

export const refundPayment = (projectId: string, paymentId: string) => post<Payment>(`/projects/${projectId}/payments/${paymentId}/refund`);
