import { useMutation, useQueryClient } from '@tanstack/react-query';
import { changeEmail, changePassword, updateProfile } from '@/api/Auth.api';
import type { User } from '@/types/user.types';
import { ME_KEY } from './useAuth';

/** The saved name or email shows everywhere at once: the menu reads the same cached user */
function useSaveUser<Values>(save: (values: Values) => Promise<User>) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: save,
        onSuccess: (user) => queryClient.setQueryData(ME_KEY, user),
    });
}

export const useUpdateProfile = () => useSaveUser(updateProfile);
export const useChangeEmail = () => useSaveUser(changeEmail);
export const useChangePassword = () => useMutation({ mutationFn: changePassword });
