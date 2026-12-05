import { Outlet } from 'react-router';
import Logo from '@/components/Logo/Logo';
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle';
import { useLogout, useMe } from '@/hooks/useAuth';
import cls from './AccountLayout.module.css';

/** The projects page: a slim header, the page in the middle */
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
                <span className={cls.who}>{user?.email}</span>
                <ThemeToggle />
                <button type="button" className={cls.logout} onClick={() => logout.mutate()} disabled={logout.isPending}>
                    Log out
                </button>
            </header>
            <Outlet />
        </>
    );
}
