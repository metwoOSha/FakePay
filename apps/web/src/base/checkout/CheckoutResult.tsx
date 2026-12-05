import clsx from 'clsx';
import { useEffect, useRef, type ReactNode } from 'react';
import Button from '@/components/Button/Button';
import Icon, { type IconName } from '@/components/Icon/Icon';
import cls from './Checkout.module.css';

type Props = {
    tone: 'success' | 'warning' | 'info' | 'muted';
    icon: IconName;
    title: string;
    amount?: string;
    children: ReactNode;
    action?: { href: string; label: string; primary?: boolean };
};

/** The end of a payment: paid, closed, refunded or not found. The heading gets focus so screen readers announce it. */
export default function CheckoutResult({ tone, icon, title, amount, children, action }: Props) {
    const heading = useRef<HTMLHeadingElement>(null);

    useEffect(() => heading.current?.focus(), []);

    return (
        <div className={cls.result}>
            <span className={clsx(cls.resultIcon, cls[tone])}>
                <Icon name={icon} size={34} strokeWidth={tone === 'success' ? 2.5 : 2} />
            </span>
            <h1 ref={heading} tabIndex={-1} className={cls.resultTitle}>
                {title}
            </h1>
            {amount && <span className={clsx(cls.resultAmount, tone === 'warning' && cls.faded)}>{amount}</span>}
            <p className={cls.resultText}>{children}</p>
            {action && (
                <Button href={action.href} variant={action.primary ? 'primary' : 'soft'} size="lg" block className={cls.resultAction}>
                    {action.label}
                </Button>
            )}
        </div>
    );
}
