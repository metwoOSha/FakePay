import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type EventsQuery, getEvents, resendEvent, sendTestWebhook } from '@/api/Webhooks.api';

const eventsKey = (projectId: string) => ['projects', projectId, 'events'] as const;

/** Refreshes every 5 seconds while something is still being delivered */
export function useEvents(projectId: string, params: EventsQuery) {
    return useQuery({
        queryKey: [...eventsKey(projectId), params],
        queryFn: () => getEvents(projectId, params),
        placeholderData: keepPreviousData,
        refetchInterval: (query) => (query.state.data?.data.some((event) => event.delivery.status === 'pending') ? 5000 : false),
    });
}

export function useResendEvent(projectId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (eventId: string) => resendEvent(projectId, eventId),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects', projectId] }),
    });
}

export function useSendTestWebhook(projectId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => sendTestWebhook(projectId),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: eventsKey(projectId) }),
    });
}
