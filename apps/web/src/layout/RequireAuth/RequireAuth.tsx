import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { getProjects } from '@/api/Projects.api';
import Spinner from '@/components/Spinner/Spinner';
import { useMe } from '@/hooks/useAuth';
import { PROJECTS_KEY } from '@/hooks/useProjects';
import DashboardSkeleton from '@/layout/DashboardLayout/DashboardSkeleton';
import cls from './RequireAuth.module.css';

/** The dashboard pages, where the projects list is needed right after the login check */
const isDashboard = (pathname: string) => pathname === '/dashboard' || pathname.startsWith('/projects/');

/** Pages behind the login. A logged-out visitor goes to /login and comes back after. */
export default function RequireAuth() {
    const { data: user, isPending } = useMe();
    const { pathname, search } = useLocation();
    const queryClient = useQueryClient();

    // Ask for the projects together with the login check, not after it: one wait instead of two
    useEffect(() => {
        if (isDashboard(pathname)) void queryClient.prefetchQuery({ queryKey: PROJECTS_KEY, queryFn: getProjects });
        // Only on the first page opened
        // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, []);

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
