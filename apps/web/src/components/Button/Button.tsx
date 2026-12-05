import clsx from 'clsx';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';
import Spinner from '@/components/Spinner/Spinner';
import cls from './Button.module.css';

type Props = {
    /** brand: the main action. primary: strong but quieter. soft: on surface-2. outline: bordered. */
    variant?: 'brand' | 'primary' | 'soft' | 'outline' | 'danger' | 'dangerSolid';
    /** lg 56px for one action on a page, md 48px, sm 44px for toolbars, xs 36px inside rows */
    size?: 'lg' | 'md' | 'sm' | 'xs';
    /** Renders a router link instead of a <button>; an http(s) address renders a plain <a> */
    href?: string;
    loading?: boolean;
    block?: boolean;
    className?: string;
    children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>;

export default function Button({
    variant = 'brand',
    size = 'md',
    href,
    loading,
    block,
    className,
    children,
    disabled,
    type = 'button',
    ...rest
}: Props) {
    const classes = clsx(cls.btn, cls[variant], cls[size], block && cls.block, className);

    if (href) {
        return /^https?:/.test(href) ? (
            <a href={href} className={classes}>
                {children}
            </a>
        ) : (
            <Link to={href} className={classes}>
                {children}
            </Link>
        );
    }

    return (
        <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
            {loading && <Spinner />}
            {children}
        </button>
    );
}
