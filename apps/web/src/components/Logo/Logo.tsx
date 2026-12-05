import clsx from 'clsx';
import { Link } from 'react-router';
import cls from './Logo.module.css';

/** Two overlapping cards: the filled one is the brand color, the outline follows the text color. */
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
    return (
        <svg className={className} width={size} height={size} viewBox="0 0 26 26" aria-hidden="true" focusable="false">
            <rect x="1" y="5" width="17" height="17" rx="4" fill="var(--color-brand)" />
            <rect x="8" y="1" width="17" height="17" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
    );
}

export default function Logo({ size = 'md', to = '/' }: { size?: 'sm' | 'md'; to?: string }) {
    return (
        <Link to={to} className={clsx(cls.logo, cls[size])} aria-label="FakePay home">
            <LogoMark size={size === 'sm' ? 24 : 28} />
            <span className={cls.name}>FakePay</span>
        </Link>
    );
}
