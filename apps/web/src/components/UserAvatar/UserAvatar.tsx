import clsx from 'clsx';
import type { User } from '@/types/user.types';
import cls from './UserAvatar.module.css';

/** What to call the person: the name, or the email until there is one */
export const displayName = (user: User) => user.name || user.email;

/** A round badge with the first letter of the name or the email */
export default function UserAvatar({ user, size = 'md' }: { user: User; size?: 'sm' | 'md' }) {
    return (
        <span aria-hidden="true" className={clsx(cls.avatar, cls[size])}>
            {displayName(user).trim().charAt(0).toUpperCase()}
        </span>
    );
}
