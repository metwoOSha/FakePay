import { Navigate, Outlet, useLocation } from 'react-router';
import Spinner from '@/components/Spinner/Spinner';
import { useMe } from '@/hooks/useAuth';
import DashboardSkeleton from '@/layout/DashboardLayout/DashboardSkeleton';
import cls from './RequireAuth.module.css';

/** The dashboard pages: they show the dashboard's frame while loading */
const isDashboard = (pathname: string) => pathname === '/dashboard' || pathname.startsWith('/projects/');

/** Pages behind the login. A logged-out visitor goes to /login and comes back after. */
export default function RequireAuth() {
    const { data: user, isPending } = useMe();
    const { pathname, search } = useLocation();

    if (isPending) {
        return isDashboard(pathname) ? (
            <DashboardSkeleton />
        ) : (
            <div className={cls.loading}>
                <Spinner />
                <span className="visually-hidden">Loading…</span>
            </div>
        );
    }
    if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;

    return <Outlet />;
}
