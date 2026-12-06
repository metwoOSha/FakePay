import { useOutletContext } from 'react-router';
import type { Project } from '@/types/project.types';

/** The project DashboardLayout found from the URL */
export function useCurrentProject() {
    return useOutletContext<Project>();
}
