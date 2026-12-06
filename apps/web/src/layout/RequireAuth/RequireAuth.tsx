import { Navigate, Outlet, useLocation } from 'react-router';
import { useMe } from '@/hooks/useAuth';

/** Pages behind the login. A logged-out visitor goes to /login and comes back after. */
export default function RequireAuth() {
    const { data: user, isPending } = useMe();
    const { pathname, search } = useLocation();

    if (isPending) return null;
    if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;

    return <Outlet />;
}
