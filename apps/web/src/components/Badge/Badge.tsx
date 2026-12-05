import clsx from 'clsx';
import type { ReactNode } from 'react';
import cls from './Badge.module.css';

export type BadgeTone = 'success' | 'warning' | 'info' | 'danger' | 'muted';

export default function Badge({ tone, size = 'md', children }: { tone: BadgeTone; size?: 'sm' | 'md'; children: ReactNode }) {
    return <span className={clsx(cls.badge, cls[tone], cls[size])}>{children}</span>;
}
