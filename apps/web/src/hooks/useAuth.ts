import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router';
import { forgotPassword, getMe, login, logout, resetPassword, signup } from '@/api/Auth.api';
import { ApiError } from '@/api/http';

export const ME_KEY = ['me'] as const;

/** Only same-site relative paths, so ?next= can't send anyone to another site */
function safeNext(next: string | null) {
    return next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
}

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

export function useLogin() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const next = safeNext(useSearchParams()[0].get('next'));

    return useMutation({
        mutationFn: login,
        onSuccess: (user) => {
            // Whatever was cached belonged to the logged-out visitor
            queryClient.clear();
            queryClient.setQueryData(ME_KEY, user);
            void navigate(next, { replace: true });
        },
    });
}

export function useSignup() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: signup,
        onSuccess: (user) => {
            queryClient.clear();
            queryClient.setQueryData(ME_KEY, user);
            void navigate('/projects', { replace: true });
        },
    });
}

export function useForgotPassword() {
    const navigate = useNavigate();

    return useMutation({
        mutationFn: forgotPassword,
        onSuccess: (_res, { email }) => navigate(`/forgot-password/sent?email=${encodeURIComponent(email)}`),
    });
}

export function useResetPassword() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: resetPassword,
        onSuccess: (user) => {
            queryClient.clear();
            queryClient.setQueryData(ME_KEY, user);
            void navigate('/dashboard', { replace: true });
        },
    });
}

export function useLogout() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: logout,
        onSettled: () => {
            queryClient.clear();
            queryClient.setQueryData(ME_KEY, null);
            void navigate('/login', { replace: true });
        },
    });
}
