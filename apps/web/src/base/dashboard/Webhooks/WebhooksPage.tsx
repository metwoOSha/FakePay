import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import Badge from '@/components/Badge/Badge';
import Button from '@/components/Button/Button';
import EmptyState from '@/components/EmptyState/EmptyState';
import Icon from '@/components/Icon/Icon';
import Notice from '@/components/Notice/Notice';
import { SkeletonRows } from '@/components/Skeleton/Skeleton';
import { useCurrentProject } from '@/hooks/useCurrentProject';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useEvents, useResendEvent, useSendTestWebhook } from '@/hooks/useWebhooks';
import { DELIVERY_STATUSES, type DeliveryStatus, type WebhookEvent } from '@/types/event.types';
import { formatTime, formatWhen } from '@/utils/format';
import { deliveryAnswer, deliveryStatus } from '@/utils/status';
import cls from '../Dashboard.module.css';
import page from './Webhooks.module.css';

const LIMIT = 20;
const MAX_TRIES = 9;
const FILTERS: { value?: DeliveryStatus; label: string }[] = [
    { label: 'All' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'pending', label: 'Retrying' },
    { value: 'failed', label: 'Failed' },
];

function deliveryFrom(value: string | null): DeliveryStatus | undefined {
    return DELIVERY_STATUSES.find((status) => status === value);
}

/** Ticks every second while `on`, for the "next try in" countdown */
function useNow(on: boolean) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!on) return;
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, [on]);

    return now;
}

function waitText(ms: number) {
    const seconds = Math.max(0, Math.round(ms / 1000));
    const minutes = Math.floor(seconds / 60);
    if (minutes >= 60) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
    return minutes > 0 ? `${minutes} min ${seconds % 60} s` : `${seconds} s`;
}

/** The selected event: what was sent and what the server answered */
function EventPanel({ event }: { event: WebhookEvent }) {
    const { delivery } = event;
    const now = useNow(delivery.status === 'pending');
    const payload = { id: event.id, object: event.object, type: event.type, createdAt: event.createdAt, data: event.data };

    let next: string | null = null;
    if (delivery.status === 'pending' && delivery.nextAttemptAt) {
        next =
            delivery.attempts === 0
                ? 'Going out now'
                : `Next try (${delivery.attempts + 1} of ${MAX_TRIES}) in ${waitText(new Date(delivery.nextAttemptAt).getTime() - now)}`;
    }

    return (
        <section aria-labelledby="event-title" className={clsx(cls.section, page.panel)}>
            <div className={page.panelHead}>
                <h2 id="event-title" className={cls.h2}>
                    {event.type}, {event.id}
                </h2>
                {next && <span className={page.next}>{next}</span>}
            </div>
            <div className={page.panelGrid}>
                <div className={page.panelCol}>
                    <span className={page.label}>What FakePay sent</span>
                    {/* Scrolls sideways when the JSON is wide */}
                    {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
                    <pre className={page.json} tabIndex={0}>
                        {JSON.stringify(payload, null, 2)}
                    </pre>
                </div>
                <div className={page.panelCol}>
                    <span className={page.label}>Last answer from your server</span>
                    {delivery.status === 'delivered' ? (
                        <pre className={clsx(page.answer, page.answerOk)}>
                            {deliveryAnswer(event)}
                            {delivery.deliveredAt && ` at ${formatTime(delivery.deliveredAt)}`}.
                        </pre>
                    ) : delivery.attempts === 0 ? (
                        <pre className={page.answer}>
                            {delivery.lastError ? `${delivery.lastError}. Add it in Settings, then send again.` : 'Not sent yet.'}
                        </pre>
                    ) : (
                        <pre className={clsx(page.answer, page.answerBad)}>
                            {delivery.lastError ?? `The server answered ${delivery.lastStatusCode}`}.{'\n\n'}
                            Your endpoint must answer 2xx within{'\n'}10 seconds. Until then FakePay tries{'\n'}again: 10 s, 30 s, 2 min, 10
                            min,
                            {'\n'}30 min, 1 h, 3 h, 6 h.
                        </pre>
                    )}
                </div>
            </div>
        </section>
    );
}

export default function WebhooksPage() {
    const project = useCurrentProject();
    useDocumentTitle(`Webhooks · ${project.name}`);
    const [params, setParams] = useSearchParams();
    const delivery = deliveryFrom(params.get('delivery'));
    const pageNumber = Math.max(1, Number(params.get('page')) || 1);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const { data, isPending, error, refetch } = useEvents(project.id, { delivery, page: pageNumber, limit: LIMIT });
    const resend = useResendEvent(project.id);
    const sendTest = useSendTestWebhook(project.id);

    const events = data?.data ?? [];
    // Opens on the first event that still has a problem, else the newest
    const selected =
        events.find((event) => event.id === selectedId) ?? events.find((event) => event.delivery.status !== 'delivered') ?? events[0];

    function update(next: { delivery?: DeliveryStatus; page?: number }) {
        const search = new URLSearchParams();
        const nextDelivery = 'delivery' in next ? next.delivery : delivery;
        if (nextDelivery) search.set('delivery', nextDelivery);
        if (next.page && next.page > 1) search.set('page', String(next.page));
        setParams(search, { replace: true });
    }

    const empty = data && data.total === 0 && !delivery;
    const first = data && data.total > 0 ? (data.page - 1) * data.limit + 1 : 0;

    return (
        <>
            <div className={cls.head}>
                <div>
                    <h1 className={cls.h1}>Webhooks</h1>
                    <p className={cls.sub}>What FakePay sent to your server and what it answered.</p>
                </div>
                <Button
                    variant="primary"
                    size="sm"
                    loading={sendTest.isPending}
                    onClick={() => sendTest.mutate(undefined, { onSuccess: (event) => setSelectedId(event.id) })}
                >
                    Send test webhook
                </Button>
            </div>

            {project.webhookUrl ? (
                <div className={page.endpoint}>
                    <span className={page.dot} aria-hidden="true" />
                    <span className={cls.muted}>Sending to</span>
                    <span className={page.url}>{project.webhookUrl}</span>
                    <Link to={`/projects/${project.id}/settings`} className={page.change}>
                        Change
                    </Link>
                </div>
            ) : (
                <div className={clsx(page.endpoint, page.off)}>
                    <Icon name="alert" />
                    <span className={page.offText}>
                        <b>Webhooks are off.</b> Add your webhook URL so your server hears about payments.
                    </span>
                    <Link to={`/projects/${project.id}/settings`} className={page.change}>
                        Add webhook URL
                    </Link>
                </div>
            )}

            {sendTest.error && <Notice tone="danger">{sendTest.error.message}</Notice>}
            {resend.error && <Notice tone="danger">{resend.error.message}</Notice>}

            {error ? (
                <div className={cls.error}>
                    <Notice tone="danger">Couldn&apos;t load webhooks. {error.message}</Notice>
                    <Button variant="soft" size="sm" onClick={() => void refetch()}>
                        Try again
                    </Button>
                </div>
            ) : isPending ? (
                <SkeletonRows rows={7} label="Loading webhooks…" />
            ) : empty ? (
                <EmptyState icon="webhook" title="No webhooks yet">
                    <p>FakePay sends one each time a payment changes. Press Send test webhook to check that your server answers.</p>
                </EmptyState>
            ) : (
                <>
                    <fieldset className={cls.filters}>
                        <legend className="visually-hidden">Filter by delivery</legend>
                        {FILTERS.map((filter) => (
                            <button
                                key={filter.label}
                                type="button"
                                className={cls.filter}
                                aria-pressed={delivery === filter.value}
                                onClick={() => update({ delivery: filter.value })}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </fieldset>

                    {events.length === 0 ? (
                        <EmptyState icon="search" title="Nothing here">
                            <p>No webhooks match this filter.</p>
                        </EmptyState>
                    ) : (
                        <div className={cls.tableBox}>
                            <table className={cls.table}>
                                <thead>
                                    <tr>
                                        <th scope="col">Event</th>
                                        <th scope="col">Delivery</th>
                                        <th scope="col">Your server answered</th>
                                        <th scope="col">Payment</th>
                                        <th scope="col">Time</th>
                                        <th scope="col">
                                            <span className="visually-hidden">Actions</span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {events.map((event) => {
                                        const status = deliveryStatus(event);
                                        const payment = event.data?.payment;
                                        return (
                                            <tr key={event.id} className={clsx(event.id === selected?.id && cls.selected)}>
                                                <td className={cls.nowrap}>
                                                    <button
                                                        type="button"
                                                        className={page.eventButton}
                                                        aria-pressed={event.id === selected?.id}
                                                        onClick={() => setSelectedId(event.id)}
                                                    >
                                                        {event.type}
                                                    </button>
                                                </td>
                                                <td className={cls.nowrap}>
                                                    <Badge tone={status.tone}>{status.label}</Badge>
                                                </td>
                                                <td data-label="Your server answered" className={cls.secondary}>
                                                    {deliveryAnswer(event)}
                                                </td>
                                                <td data-label="Payment" className={cls.num}>
                                                    {payment ? (
                                                        <Link to={`/projects/${project.id}/payments/${payment.id}`}>{payment.id}</Link>
                                                    ) : (
                                                        <span className={cls.muted}>Test, no payment</span>
                                                    )}
                                                </td>
                                                <td data-label="Time" className={clsx(cls.muted, cls.nowrap)}>
                                                    {formatWhen(event.createdAt)}
                                                </td>
                                                <td className={cls.right}>
                                                    {event.delivery.status !== 'delivered' && (
                                                        <Button
                                                            variant="outline"
                                                            size="xs"
                                                            aria-label={`Send ${event.type} ${payment ? `for ${payment.id} ` : ''}again`}
                                                            loading={resend.isPending && resend.variables === event.id}
                                                            onClick={() => resend.mutate(event.id)}
                                                        >
                                                            Send again
                                                        </Button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {data.total > LIMIT && (
                        <div className={cls.pager}>
                            <span>
                                Showing {first}–{first + events.length - 1} of {data.total}
                            </span>
                            <div className={cls.pagerButtons}>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={pageNumber <= 1}
                                    onClick={() => update({ page: pageNumber - 1 })}
                                >
                                    Newer
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={!data.hasMore}
                                    onClick={() => update({ page: pageNumber + 1 })}
                                >
                                    Older
                                </Button>
                            </div>
                        </div>
                    )}

                    {selected && <EventPanel event={selected} />}
                </>
            )}
        </>
    );
}
