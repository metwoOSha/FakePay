import type { CardValues, Checkout } from '@/types/checkout.types';
import { get, post } from './http';

export const getCheckout = (id: string) => get<Checkout>(`/checkout/${id}`);

export const payCheckout = (id: string, card: CardValues) =>
    post<{ status: 'succeeded'; redirectUrl: string }>(`/checkout/${id}/pay`, card);
