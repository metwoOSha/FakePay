import clsx from 'clsx';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import Badge from '@/components/Badge/Badge';
import Button from '@/components/Button/Button';
import EmptyState from '@/components/EmptyState/EmptyState';
import Notice from '@/components/Notice/Notice';
import { SkeletonRows } from '@/components/Skeleton/Skeleton';
import { LINKS } from '@/config/links';
import { useCurrentProject } from '@/hooks/useCurrentProject';
import { useDebounced } from '@/hooks/useDebounced';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { usePaymentCounts, usePayments } from '@/hooks/usePayments';
import { PAYMENT_STATUSES, type PaymentStatus } from '@/types/payment.types';
import { cardBrandName, formatMoney, formatWhen } from '@/utils/format';
import { PAYMENT_STATUS } from '@/utils/status';
import cls from '../Dashboard.module.css';

const LIMIT = 20;

function statusFrom(value: string | null): PaymentStatus | undefined {
    return PAYMENT_STATUSES.find((status) => status === value);
}

export default function PaymentsPage() {
    const project = useCurrentProject();
    useDocumentTitle(`Payments · ${project.name}`);
    const [params, setParams] = useSearchParams();
    const status = statusFrom(params.get('status'));
    const page = Math.max(1, Number(params.get('page')) || 1);
    const [order, setOrder] = useState(params.get('order') ?? '');
    const orderReference = useDebounced(order.trim()) || undefined;

    const { data, isPending, error, refetch } = usePayments(project.id, { status, orderReference, page, limit: LIMIT });
    const { data: counts, isError: countsFailed } = usePaymentCounts(project.id, orderReference);

    /** Change the filters; every change starts again from the first page */
    function update(next: { status?: PaymentStatus; order?: string; page?: number }) {
        const search = new URLSearchParams();
        const nextStatus = 'status' in next ? next.status : status;
        const nextOrder = next.order ?? order;
        if (nextStatus) search.set('status', nextStatus);
        if (nextOrder.trim()) search.set('order', nextOrder.trim());
        if (next.page && next.page > 1) search.set('page', String(next.page));
        setParams(search, { replace: true });
    }

    const noPaymentsAtAll = counts?.all === 0 && !orderReference;
    const first = data && data.total > 0 ? (data.page - 1) * data.limit + 1 : 0;
    const last = data ? first + data.data.length - 1 : 0;

    return (
        <>
            <div className={cls.head}>
                <div>
                    <h1 className={cls.h1}>Payments</h1>
                    <p className={cls.sub}>Every payment this project created, newest first.</p>
                </div>
                {!noPaymentsAtAll && (
                    <label className={cls.search}>
                        Find by order
                        <input
                            className={cls.input}
                            type="search"
                            placeholder="Order reference, e.g. 5D3E0A9B"
                            value={order}
                            onChange={(event) => {
                                setOrder(event.target.value);
                                update({ order: event.target.value });
                            }}
                        />
                    </label>
                )}
            </div>

            {error ? (
                <div className={cls.error}>
                    <Notice tone="danger">Couldn&apos;t load payments. {error.message}</Notice>
                    <Button variant="soft" size="sm" onClick={() => void refetch()}>
                        Try again
                    </Button>
                </div>
            ) : isPending ? (
                <SkeletonRows rows={8} label="Loading payments…" />
            ) : noPaymentsAtAll ? (
                <EmptyState icon="card" title="No payments yet">
                    <p>They show up here as soon as your app creates one through the API.</p>
                    <code className={cls.emptyCode}>
                        POST /v1/payments{'\n'}Authorization: Bearer {project.apiKeyPrefix}
                    </code>
                    <Link to={LINKS.docs}>Read how to create a payment</Link>
                </EmptyState>
            ) : (
                <>
                    <fieldset className={cls.filters}>
                        <legend className="visually-hidden">Filter by status</legend>
                        {([undefined, ...PAYMENT_STATUSES] as const).map((item) => (
                            <button
                                key={item ?? 'all'}
                                type="button"
                                className={cls.filter}
                                aria-pressed={status === item}
                                onClick={() => update({ status: item })}
                            >
                                {item ? PAYMENT_STATUS[item].label : 'All'}{' '}
                                {/* The number's place is kept while it loads, so the buttons don't jump */}
                                {counts ? (
                                    <span className={cls.count}>{counts[item ?? 'all']}</span>
                                ) : countsFailed ? null : (
                                    // No numbers if they couldn't load: the buttons still filter
                                    <span className={clsx(cls.count, cls.countLoading)} aria-hidden="true" />
                                )}
                            </button>
                        ))}
                    </fieldset>

                    {data.data.length === 0 ? (
                        <EmptyState icon="search" title="Nothing here">
                            <p>No payments match these filters.</p>
                        </EmptyState>
                    ) : (
                        <div className={cls.tableBox}>
                            <table className={cls.table}>
                                <thead>
                                    <tr>
                                        <th scope="col">Amount</th>
                                        <th scope="col">Status</th>
                                        <th scope="col">Order</th>
                                        <th scope="col">Description</th>
                                        <th scope="col">Card</th>
                                        <th scope="col">Created</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.data.map((payment) => (
                                        <tr key={payment.id} className={cls.clickRow}>
                                            <td className={cls.amount}>
                                                <Link to={payment.id} className={cls.rowLink}>
                                                    {formatMoney(payment.amount, payment.currency)}
                                                </Link>
                                            </td>
                                            <td>
                                                <Badge tone={PAYMENT_STATUS[payment.status].tone}>
                                                    {PAYMENT_STATUS[payment.status].label}
                                                </Badge>
                                            </td>
                                            <td data-label="Order" className={cls.num}>
                                                {payment.orderReference}
                                            </td>
                                            <td data-label="Description" className={cls.secondary}>
                                                {payment.description ?? '—'}
                                            </td>
                                            <td data-label="Card" className={clsx(cls.muted, cls.nowrap)}>
                                                {payment.card ? `${cardBrandName(payment.card.brand)} •• ${payment.card.last4}` : '—'}
                                            </td>
                                            <td data-label="Created" className={clsx(cls.muted, cls.nowrap)}>
                                                {formatWhen(payment.createdAt)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {data.total > 0 && (
                        <div className={cls.pager}>
                            <span>
                                Showing {first}–{last} of {data.total}
                            </span>
                            <div className={cls.pagerButtons}>
                                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>
                                    Newer
                                </Button>
                                <Button variant="outline" size="sm" disabled={!data.hasMore} onClick={() => update({ page: page + 1 })}>
                                    Older
                                </Button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </>
    );
}
