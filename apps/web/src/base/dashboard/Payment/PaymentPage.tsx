import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ApiError } from '@/api/http';
import Badge from '@/components/Badge/Badge';
import Button from '@/components/Button/Button';
import Dialog from '@/components/Dialog/Dialog';
import Icon from '@/components/Icon/Icon';
import Notice from '@/components/Notice/Notice';
import Skeleton from '@/components/Skeleton/Skeleton';
import { useCurrentProject } from '@/hooks/useCurrentProject';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { usePayment, useRefund } from '@/hooks/usePayments';
import { useResendEvent } from '@/hooks/useWebhooks';
import type { PaymentDetails } from '@/types/payment.types';
import { cardBrandName, formatDateTime, formatMoney } from '@/utils/format';
import { deliveryAnswer, deliveryStatus, PAYMENT_STATUS } from '@/utils/status';
import cls from '../Dashboard.module.css';
import page from './Payment.module.css';

/** When the payment changed state, by status */
function timeline(payment: PaymentDetails) {
    const rows = [{ label: 'Created', value: formatDateTime(payment.createdAt) }];
    if (payment.paidAt) rows.push({ label: 'Paid', value: formatDateTime(payment.paidAt) });
    if (payment.refundedAt) rows.push({ label: 'Refunded', value: formatDateTime(payment.refundedAt) });
    if (payment.status === 'pending') rows.push({ label: 'Expires', value: formatDateTime(payment.expiresAt) });
    if (payment.status === 'expired') rows.push({ label: 'Expired', value: formatDateTime(payment.expiresAt) });
    return rows;
}

export default function PaymentPage() {
    const project = useCurrentProject();
    const { paymentId = '' } = useParams();
    const { data: payment, isPending, error } = usePayment(project.id, paymentId);
    const refund = useRefund(project.id, paymentId);
    const resend = useResendEvent(project.id);
    const [confirming, setConfirming] = useState(false);
    useDocumentTitle(`${payment ? formatMoney(payment.amount, payment.currency) : 'Payment'} · ${project.name}`);

    const back = (
        <Link to={`/projects/${project.id}/payments`} className={page.back}>
            <Icon name="back" size={16} />
            Payments
        </Link>
    );

    if (isPending) {
        return (
            <div className={page.page}>
                {back}
                <Skeleton width={220} height={34} />
                <Skeleton height={220} />
            </div>
        );
    }

    if (error) {
        const missing = error instanceof ApiError && error.status === 404;
        return (
            <div className={page.page}>
                {back}
                <Notice tone="danger">{missing ? 'This project has no payment with this id.' : error.message}</Notice>
            </div>
        );
    }

    const amount = formatMoney(payment.amount, payment.currency);
    const status = PAYMENT_STATUS[payment.status];
    const metadata = Object.entries(payment.metadata);

    return (
        <div className={page.page}>
            {back}

            <div className={page.head}>
                <div className={page.title}>
                    <div className={page.amountRow}>
                        <h1 className={page.amount}>{amount}</h1>
                        <Badge tone={status.tone}>{status.label}</Badge>
                    </div>
                    {payment.description && <span className={cls.secondary}>{payment.description}</span>}
                    <span className={page.id}>{payment.id}</span>
                </div>
                {payment.status === 'succeeded' && (
                    <Button variant="danger" size="sm" onClick={() => setConfirming(true)}>
                        Refund payment
                    </Button>
                )}
                {payment.status === 'pending' && (
                    <Button href={payment.checkoutUrl} variant="outline" size="sm">
                        Open the checkout page
                    </Button>
                )}
            </div>

            {refund.isSuccess && <Notice tone="success">Refunded. Your server gets a payment.refunded webhook.</Notice>}

            <section aria-labelledby="details" className={cls.section}>
                <h2 id="details" className={cls.h2}>
                    Details
                </h2>
                <dl className={cls.details}>
                    <div>
                        <dt>Order reference</dt>
                        <dd className={cls.num}>{payment.orderReference}</dd>
                    </div>
                    <div>
                        <dt>Card</dt>
                        <dd>{payment.card ? `${cardBrandName(payment.card.brand)} ending ${payment.card.last4}` : 'Not paid'}</dd>
                    </div>
                    {timeline(payment).map((row) => (
                        <div key={row.label}>
                            <dt>{row.label}</dt>
                            <dd>{row.value}</dd>
                        </div>
                    ))}
                    <div>
                        <dt>Success URL</dt>
                        <dd>{payment.successUrl}</dd>
                    </div>
                    <div>
                        <dt>Cancel URL</dt>
                        <dd>{payment.cancelUrl}</dd>
                    </div>
                    <div>
                        <dt>Metadata</dt>
                        <dd className={cls.num}>
                            {metadata.length ? metadata.map(([key, value]) => `${key}: ${value}`).join(', ') : 'None'}
                        </dd>
                    </div>
                </dl>
            </section>

            <section aria-labelledby="webhooks" className={cls.section}>
                <div className={page.sectionHead}>
                    <h2 id="webhooks" className={cls.h2}>
                        Webhooks for this payment
                    </h2>
                    <Link to={`/projects/${project.id}/webhooks`}>All webhooks</Link>
                </div>
                {payment.events.length === 0 ? (
                    <p className={cls.muted}>None yet. FakePay sends one when the payment is paid, expires or gets refunded.</p>
                ) : (
                    <ul className={page.events}>
                        {payment.events.map((event) => {
                            const delivery = deliveryStatus(event);
                            return (
                                <li key={event.id} className={page.event}>
                                    <span className={page.eventType}>{event.type}</span>
                                    <Badge tone={delivery.tone} size="sm">
                                        {delivery.label}
                                    </Badge>
                                    <span className={page.eventAnswer}>{deliveryAnswer(event)}</span>
                                    {event.delivery.status !== 'delivered' && (
                                        <Button
                                            variant="outline"
                                            size="xs"
                                            aria-label={`Send ${event.type} again`}
                                            loading={resend.isPending && resend.variables === event.id}
                                            onClick={() => resend.mutate(event.id)}
                                        >
                                            Send again
                                        </Button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>

            <Dialog
                open={confirming}
                onClose={() => setConfirming(false)}
                title={`Refund ${amount}?`}
                description="The payment becomes Refunded and your server gets a payment.refunded webhook. You can't undo this."
            >
                {refund.error && <Notice tone="danger">{refund.error.message}</Notice>}
                <div className={page.dialogActions}>
                    <Button
                        variant="dangerSolid"
                        size="sm"
                        loading={refund.isPending}
                        onClick={() => refund.mutate(undefined, { onSuccess: () => setConfirming(false) })}
                    >
                        Refund {amount}
                    </Button>
                    {/* The safe choice gets the focus, so Enter never refunds by accident */}
                    {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
                    <Button variant="outline" size="sm" autoFocus onClick={() => setConfirming(false)}>
                        Keep the payment
                    </Button>
                </div>
            </Dialog>
        </div>
    );
}
