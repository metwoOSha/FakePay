import clsx from 'clsx';
import type { ReactNode } from 'react';
import cls from './PlasticCard.module.css';

type Props = {
    /** "4242 4242 •••• ••••" */
    number?: string;
    /** VISA, Mastercard, or nothing yet */
    brand?: string;
    size?: 'lg' | 'md';
    className?: string;
    /** On top of the card, e.g. the PAID stamp */
    children?: ReactNode;
};

/** The violet FakePay card from the landing and the log in page. Decorative. */
export default function PlasticCard({ number = '•••• •••• •••• ••••', brand, size = 'md', className, children }: Props) {
    return (
        <span className={clsx(cls.card, cls[size], className)}>
            <svg className={cls.watermark} viewBox="0 0 26 26" aria-hidden="true">
                <rect x="1" y="5" width="17" height="17" rx="4" fill="#fff" />
                <rect x="8" y="1" width="17" height="17" rx="4" fill="none" stroke="#fff" strokeWidth="1.2" />
            </svg>
            <span className={cls.top}>
                <span className={cls.name}>
                    <svg width="20" height="20" viewBox="0 0 26 26" aria-hidden="true">
                        <rect x="1" y="5" width="17" height="17" rx="4" fill="rgba(255,255,255,.35)" />
                        <rect x="8" y="1" width="17" height="17" rx="4" fill="none" stroke="#fff" strokeWidth="2" />
                    </svg>
                    FakePay
                </span>
                <span className={cls.brand}>{brand}</span>
            </span>
            <span className={cls.chip} aria-hidden="true" />
            <span className={cls.number}>{number}</span>
            <span className={cls.bottom}>
                <span>Any name</span>
                <span className="mono">08/28</span>
            </span>
            {children}
        </span>
    );
}
