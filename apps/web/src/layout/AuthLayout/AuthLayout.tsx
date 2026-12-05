import { Navigate, Outlet, useLocation } from 'react-router';
import Icon from '@/components/Icon/Icon';
import Logo from '@/components/Logo/Logo';
import PlasticCard from '@/components/PlasticCard/PlasticCard';
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle';
import { useMe } from '@/hooks/useAuth';
import cls from './AuthLayout.module.css';

const POINTS = {
    login: [
        'Switch between projects at the top of the dashboard',
        'See every payment and webhook as it happens',
        'Make a new key if an old one leaks',
    ],
    signup: [
        'Up to 20 projects on one account',
        'Each project gets its own API key and webhook URL',
        'Payments, webhooks and refunds in one dashboard',
    ],
    reset: [
        'The reset link works once and for 30 minutes',
        'Your projects and keys stay as they are',
        'API keys keep working while you reset',
    ],
};

function pointsFor(pathname: string) {
    if (pathname.startsWith('/signup')) return POINTS.signup;
    if (pathname.startsWith('/forgot') || pathname.startsWith('/reset')) return POINTS.reset;
    return POINTS.login;
}

/** Log in, sign up and password reset: the form on the left, the card on the right. */
export default function AuthLayout() {
    const { pathname } = useLocation();
    const { data: user } = useMe();

    // Logged in already: the dashboard is where they want to be. Resetting still works when logged in.
    if (user && !pathname.startsWith('/reset-password')) return <Navigate to="/dashboard" replace />;

    return (
        <div className={cls.grid}>
            <div className={cls.column}>
                <header className={cls.top}>
                    <Logo />
                    <ThemeToggle />
                </header>
                <main id="main" className={cls.main}>
                    <div className={cls.form}>
                        <Outlet />
                    </div>
                </main>
            </div>

            <aside className={cls.side} aria-hidden="true">
                <div className={cls.glow} />
                <div className={cls.art}>
                    <PlasticCard />
                </div>
                <ul className={cls.points}>
                    {pointsFor(pathname).map((point) => (
                        <li key={point}>
                            <span className={cls.tick}>
                                <Icon name="check" size={13} strokeWidth={3} />
                            </span>
                            {point}
                        </li>
                    ))}
                </ul>
            </aside>
        </div>
    );
}
