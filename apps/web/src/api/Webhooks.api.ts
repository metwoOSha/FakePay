import type { DeliveryStatus, WebhookEvent } from '@/types/event.types';
import type { Page } from '@/types/payment.types';
import { get, post, query } from './http';

export type EventsQuery = { delivery?: DeliveryStatus; page?: number; limit?: number };

export const getEvents = (projectId: string, params: EventsQuery = {}) =>
    get<Page<WebhookEvent>>(`/projects/${projectId}/events${query(params)}`);

export const resendEvent = (projectId: string, eventId: string) => post<WebhookEvent>(`/projects/${projectId}/events/${eventId}/resend`);

export const sendTestWebhook = (projectId: string) => post<WebhookEvent>(`/projects/${projectId}/webhooks/test`);
