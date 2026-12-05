import type { NewProjectValues, WebhookUrlValues } from '@/schemas/project.schema';
import type { Project, ProjectDetails, ProjectWithKey } from '@/types/project.types';
import { get, patch, post } from './http';

export const getProjects = () => get<Project[]>('/projects');
export const getProject = (id: string) => get<ProjectDetails>(`/projects/${id}`);

export const createProject = (values: NewProjectValues) =>
    post<ProjectWithKey>('/projects', { name: values.name, webhookUrl: values.webhookUrl || undefined });

/** An empty URL turns webhooks off */
export const setWebhookUrl = (id: string, values: WebhookUrlValues) =>
    patch<ProjectDetails>(`/projects/${id}`, { webhookUrl: values.webhookUrl || null });

export const rotateKey = (id: string) => post<ProjectWithKey>(`/projects/${id}/rotate-key`);
