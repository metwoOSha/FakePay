import { NavLink, Outlet } from 'react-router';
import Logo from '@/components/Logo/Logo';
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle';
import UserAvatar, { displayName } from '@/components/UserAvatar/UserAvatar';
import { useLogout, useMe } from '@/hooks/useAuth';
import cls from './AccountLayout.module.css';

/** The projects and account pages: a slim header, the page in the middle */
export default function AccountLayout() {
    const { data: user } = useMe();
    const logout = useLogout();

    return (
        <>
            <a href="#main" className="skip-link">
                Skip to content
            </a>
            <header className={cls.top}>
                <Logo />
                {user && (
                    <NavLink to="/account" className={cls.who} aria-label={`Account: ${displayName(user)}`}>
                        <UserAvatar user={user} size="sm" />
                        <span className={cls.whoName}>{displayName(user)}</span>
                    </NavLink>
                )}
                <ThemeToggle />
                <button type="button" className={cls.logout} onClick={() => logout.mutate()} disabled={logout.isPending}>
                    Log out
                </button>
            </header>
            <Outlet />
        </>
    );
}
