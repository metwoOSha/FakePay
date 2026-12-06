import type { ReactNode } from 'react';
import Icon, { type IconName } from '@/components/Icon/Icon';
import cls from './EmptyState.module.css';

export default function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
    return (
        <section className={cls.empty}>
            <span className={cls.icon}>
                <Icon name={icon} size={28} />
            </span>
            <h2 className={cls.title}>{title}</h2>
            {children}
        </section>
    );
}
