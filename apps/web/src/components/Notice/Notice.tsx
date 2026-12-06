import clsx from 'clsx';
import type { ReactNode } from 'react';
import Icon, { type IconName } from '@/components/Icon/Icon';
import cls from './Notice.module.css';

const ICONS: Record<Tone, IconName> = { info: 'info', warning: 'warning', danger: 'alert', success: 'check', muted: 'info' };

type Tone = 'info' | 'warning' | 'danger' | 'success' | 'muted';

/** A colored box with an icon. Danger notices are alerts, so screen readers read them out at once. */
export default function Notice({
    tone = 'info',
    id,
    className,
    children,
}: {
    tone?: Tone;
    id?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div id={id} role={tone === 'danger' ? 'alert' : 'note'} className={clsx(cls.notice, cls[tone], className)}>
            <Icon name={ICONS[tone]} className={cls.icon} />
            <div className={cls.text}>{children}</div>
        </div>
    );
}
