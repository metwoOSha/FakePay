import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getCheckout, payCheckout } from '@/api/Checkout.api';
import { ApiError } from '@/api/http';
import type { CardValues, Checkout } from '@/types/checkout.types';

const checkoutKey = (id: string) => ['checkout', id] as const;

export function useCheckout(id: string) {
    return useQuery({
        queryKey: checkoutKey(id),
        queryFn: () => getCheckout(id),
        // A missing payment stays missing; only a lost connection is worth another try
        retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
    });
}

export function usePay(id: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (card: CardValues) => payCheckout(id, card),
        onError: (error) => {
            // Paid in another tab, expired or refunded meanwhile: show that state instead of the form
            if (error instanceof ApiError && error.status === 409) {
                const checkout = (error.body as { checkout?: Checkout } | undefined)?.checkout;
                if (checkout) queryClient.setQueryData(checkoutKey(id), checkout);
            }
        },
        onSuccess: () => queryClient.invalidateQueries({ queryKey: checkoutKey(id) }),
    });
}
