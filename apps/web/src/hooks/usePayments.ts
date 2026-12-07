import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { getPayment, getPayments, type PaymentsQuery, refundPayment } from '@/api/Payments.api';
import { PAYMENT_STATUSES, type PaymentStatus } from '@/types/payment.types';

const paymentsKey = (projectId: string) => ['projects', projectId, 'payments'] as const;

export function usePayments(projectId: string, params: PaymentsQuery) {
    return useQuery({
        queryKey: [...paymentsKey(projectId), 'list', params],
        queryFn: () => getPayments(projectId, params),
        // Paging and filtering keep the old rows on screen until the new ones arrive
        placeholderData: keepPreviousData,
    });
}

/** How many payments each status has, for the filter buttons. One small request per status. */
export function usePaymentCounts(projectId: string, orderReference?: string) {
    const statuses = [undefined, ...PAYMENT_STATUSES] as const;
    const results = useQueries({
        queries: statuses.map((status) => ({
            queryKey: [...paymentsKey(projectId), 'count', status ?? 'all', orderReference ?? ''],
            queryFn: () => getPayments(projectId, { status, orderReference, limit: 1 }),
            select: (page: { total: number }) => page.total,
        })),
    });

    return Object.fromEntries(statuses.map((status, i) => [status ?? 'all', results[i]?.data])) as Record<
        PaymentStatus | 'all',
        number | undefined
    >;
}

export function usePayment(projectId: string, paymentId: string) {
    return useQuery({
        queryKey: [...paymentsKey(projectId), paymentId],
        queryFn: () => getPayment(projectId, paymentId),
        // While a webhook is on its way, ask again, so "Sending" turns into the result without a reload
        refetchInterval: (query) => (query.state.data?.events.some((event) => event.delivery.status === 'pending') ? 5000 : false),
    });
}

export function useRefund(projectId: string, paymentId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => refundPayment(projectId, paymentId),
        // The status, the counts and the new payment.refunded webhook all changed
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects', projectId] }),
    });
}
