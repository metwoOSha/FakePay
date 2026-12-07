import { Navigate } from 'react-router';
import DashboardSkeleton from '@/layout/DashboardLayout/DashboardSkeleton';
import { useProjects } from '@/hooks/useProjects';
import { lastProject } from '@/utils/last-project';

/** /dashboard: the project opened last time, the first one, or the projects page when there are none */
export default function DashboardHome() {
    const { data: projects, isPending } = useProjects();
    if (isPending) return <DashboardSkeleton />;

    const last = lastProject();
    const project = projects?.find((item) => item.id === last) ?? projects?.[0];

    return <Navigate to={project ? `/projects/${project.id}/payments` : '/projects'} replace />;
}
