import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getPayment, getPaymentCounts, getPayments, type PaymentsQuery, refundPayment } from '@/api/Payments.api';

const paymentsKey = (projectId: string) => ['projects', projectId, 'payments'] as const;

export function usePayments(projectId: string, params: PaymentsQuery) {
    return useQuery({
        queryKey: [...paymentsKey(projectId), 'list', params],
        queryFn: () => getPayments(projectId, params),
        // Paging and filtering keep the old rows on screen until the new ones arrive
        placeholderData: keepPreviousData,
    });
}

/** How many payments each status has, for the filter buttons: one request for all of them */
export function usePaymentCounts(projectId: string, orderReference?: string) {
    return useQuery({
        queryKey: [...paymentsKey(projectId), 'counts', orderReference ?? ''],
        queryFn: () => getPaymentCounts(projectId, orderReference),
        // Typing in the search keeps the old numbers on the buttons until the new ones arrive
        placeholderData: keepPreviousData,
    });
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
