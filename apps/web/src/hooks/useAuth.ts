import { useQuery } from '@tanstack/react-query';
import { getMe } from '@/api/Auth.api';
import { ApiError } from '@/api/http';

export const ME_KEY = ['me'] as const;

/** The logged-in user, or null. 401 is an answer here, not an error. */
export function useMe() {
    return useQuery({
        queryKey: ME_KEY,
        queryFn: async () => {
            try {
                return await getMe();
            } catch (error) {
                if (error instanceof ApiError && error.status === 401) return null;
                throw error;
            }
        },
        staleTime: 5 * 60_000,
    });
}
