import clsx from 'clsx';
import { useEffect } from 'react';
import { useParams } from 'react-router';
import { ApiError } from '@/api/http';
import Button from '@/components/Button/Button';
import Icon from '@/components/Icon/Icon';
import { LogoMark } from '@/components/Logo/Logo';
import Skeleton from '@/components/Skeleton/Skeleton';
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle';
import { useCheckout } from '@/hooks/useCheckout';
import { formatSeconds, useCountdown } from '@/hooks/useCountdown';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import type { Checkout } from '@/types/checkout.types';
import { formatMoney } from '@/utils/format';
import CardForm from './CardForm';
import cls from './Checkout.module.css';
import CheckoutResult from './CheckoutResult';

function Loading() {
    return (
        <output className={cls.loading}>
            <span className="visually-hidden">Loading payment…</span>
            <span className={cls.row}>
                <Skeleton width={40} height={40} />
                <span className={cls.stack}>
                    <Skeleton width={120} height={14} />
                    <Skeleton width={90} height={12} />
                </span>
            </span>
            <Skeleton width={110} height={14} />
            <Skeleton width={200} height={44} />
            <Skeleton height={138} />
            <Skeleton height={68} />
            <Skeleton height={56} round />
        </output>
    );
}

function Pending({ checkout, refetch }: { checkout: Checkout; refetch: () => void }) {
    const left = useCountdown(checkout.expiresAt);
    const hurry = left <= 60;

    // Time ran out on screen: ask the server, which closes the payment and says so
    useEffect(() => {
        if (left === 0) refetch();
    }, [left, refetch]);

    return (
        <>
            <div className={cls.summary}>
                {checkout.description && <span className={cls.description}>{checkout.description}</span>}
                <span className={cls.amount}>{formatMoney(checkout.amount, checkout.currency)}</span>
                <span className={clsx(cls.timer, hurry && cls.hurry)}>
                    <Icon name="clock" size={14} />
                    {hurry ? 'Less than a minute left' : 'Pay within'}&nbsp;<b>{formatSeconds(left)}</b>
                </span>
                <output className="visually-hidden" aria-live="polite">
                    {hurry ? 'Less than a minute left to pay.' : ''}
                </output>
                <p className={cls.demoNote}>
                    <Icon name="info" size={16} />
                    <span>Demo payment, no real money. Enter any card numbers, just not your real card.</span>
                </p>
            </div>
            <CardForm checkout={checkout} />
        </>
    );
}

/** Paid: back to the shop on its own after 3 seconds, or at once with the button */
function useRedirect(url: string | null) {
    useEffect(() => {
        if (!url) return;
        const timer = window.setTimeout(() => window.location.assign(url), 3000);
        return () => window.clearTimeout(timer);
    }, [url]);
}

function Result({ checkout }: { checkout: Checkout }) {
    useRedirect(checkout.status === 'succeeded' ? checkout.successUrl : null);

    const amount = formatMoney(checkout.amount, checkout.currency);
    const shop = checkout.project.name;

    switch (checkout.status) {
        case 'succeeded':
            return (
                <CheckoutResult
                    tone="success"
                    icon="check"
                    title="Payment successful"
                    amount={amount}
                    action={{ href: checkout.successUrl ?? checkout.cancelUrl, label: `Back to ${shop}`, primary: true }}
                >
                    Paid with a card ending {checkout.card?.last4}. Taking you back to {shop}…
                </CheckoutResult>
            );
        case 'refunded':
            return (
                <CheckoutResult
                    tone="info"
                    icon="refund"
                    title="Payment refunded"
                    amount={amount}
                    action={{ href: checkout.cancelUrl, label: `Back to ${shop}` }}
                >
                    {shop} refunded this payment. This link can&apos;t be paid again.
                </CheckoutResult>
            );
        default:
            return (
                <CheckoutResult
                    tone="warning"
                    icon="clock"
                    title="This payment is closed"
                    amount={amount}
                    action={{ href: checkout.cancelUrl, label: `Back to ${shop}` }}
                >
                    Time to pay ran out, or {shop} cancelled the order. Nothing was charged. Go back to start again.
                </CheckoutResult>
            );
    }
}

/** The page buyers open from checkoutUrl. No FakePay account needed: the payment id in the link is enough. */
export default function CheckoutPage() {
    const { paymentId = '' } = useParams();
    const { data: checkout, isPending, error, refetch } = useCheckout(paymentId);
    useDocumentTitle(checkout ? `Pay ${formatMoney(checkout.amount, checkout.currency)} to ${checkout.project.name}` : 'Checkout');

    const notFound = error instanceof ApiError && error.status === 404;

    return (
        <div className={cls.page}>
            <main className={cls.sheet}>
                {isPending ? (
                    <Loading />
                ) : notFound ? (
                    <CheckoutResult tone="muted" icon="search" title="Payment not found">
                        This link doesn&apos;t match any payment. Go back to the shop and press Pay again.
                    </CheckoutResult>
                ) : error ? (
                    <div className={cls.result}>
                        <span className={clsx(cls.resultIcon, cls.muted)}>
                            <Icon name="offline" size={34} />
                        </span>
                        <h1 className={cls.resultTitle}>Couldn&apos;t load this payment</h1>
                        <p className={cls.resultText}>FakePay didn&apos;t answer. Check your connection and try again.</p>
                        <Button variant="primary" size="lg" block className={cls.resultAction} onClick={() => void refetch()}>
                            Try again
                        </Button>
                    </div>
                ) : (
                    <>
                        <header className={cls.header}>
                            <span className={cls.shopMark} aria-hidden="true">
                                {checkout.project.name.charAt(0).toUpperCase()}
                            </span>
                            <span className={cls.shop}>
                                <span className={cls.shopName}>{checkout.project.name}</span>
                                <span className={cls.order}>Order {checkout.orderReference}</span>
                            </span>
                            <ThemeToggle variant="soft" className={cls.theme} />
                        </header>
                        {checkout.status === 'pending' ? (
                            <Pending checkout={checkout} refetch={() => void refetch()} />
                        ) : (
                            <Result checkout={checkout} />
                        )}
                    </>
                )}

                <footer className={cls.footer}>
                    <span>Powered by</span>
                    <LogoMark size={16} />
                    <b>FakePay</b>
                </footer>
            </main>
        </div>
    );
}
