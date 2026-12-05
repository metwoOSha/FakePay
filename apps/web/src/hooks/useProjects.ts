import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createProject, getProject, getProjects, rotateKey, setWebhookUrl } from '@/api/Projects.api';
import type { WebhookUrlValues } from '@/schemas/project.schema';
import type { Project } from '@/types/project.types';

export const PROJECTS_KEY = ['projects'] as const;
export const projectKey = (id: string) => ['projects', id] as const;

export function useProjects() {
    return useQuery({ queryKey: PROJECTS_KEY, queryFn: getProjects });
}

export function useProject(id: string) {
    return useQuery({ queryKey: projectKey(id), queryFn: () => getProject(id) });
}

/** The answer has the secret key: the page shows it once and never asks for it again */
export function useCreateProject() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createProject,
        onSuccess: (project) => {
            queryClient.setQueryData<Project[]>(PROJECTS_KEY, (list) => [...(list ?? []), project]);
            queryClient.setQueryData(projectKey(project.id), project);
        },
    });
}

export function useSetWebhookUrl(id: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (values: WebhookUrlValues) => setWebhookUrl(id, values),
        onSuccess: (project) => {
            queryClient.setQueryData(projectKey(id), project);
            void queryClient.invalidateQueries({ queryKey: PROJECTS_KEY, exact: true });
        },
    });
}

export function useRotateKey(id: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => rotateKey(id),
        onSuccess: (project) => {
            queryClient.setQueryData(projectKey(id), project);
            void queryClient.invalidateQueries({ queryKey: PROJECTS_KEY, exact: true });
        },
    });
}
