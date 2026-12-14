import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import CopyButton from '@/components/CopyButton/CopyButton';
import Notice from '@/components/Notice/Notice';
import type { HttpMethod } from '@/config/docs';
import cls from './Blocks.module.css';

export function Method({ method, className }: { method: HttpMethod; className?: string }) {
    return <span className={clsx(cls.method, cls[method.toLowerCase()], className)}>{method}</span>;
}

export function Step({ n, of }: { n: number; of: number }) {
    return (
        <p className={cls.step}>
            Step {n} of {of}
        </p>
    );
}

export function Callout({ type = 'info', children }: { type?: 'info' | 'warn'; children: ReactNode }) {
    return (
        <Notice tone={type === 'warn' ? 'warning' : 'info'} className={cls.callout}>
            {children}
        </Notice>
    );
}

export function Endpoint({ method, path }: { method: HttpMethod; path: string }) {
    return (
        <div className={cls.endpoint}>
            <Method method={method} className={cls.endpointMethod} />
            <code className={cls.path}>{path}</code>
            <CopyButton text={`${method} ${path}`} label="Copy endpoint" className={cls.endpointCopy} />
        </div>
    );
}

export function Param({ name, type, required, children }: { name: string; type: string; required?: boolean; children: ReactNode }) {
    return (
        <div className={cls.param}>
            <div className={cls.paramHead}>
                <code className={cls.paramName}>{name}</code>
                <span className={cls.paramType}>{type}</span>
                <span className={required ? cls.required : cls.optional}>{required ? 'required' : 'optional'}</span>
            </div>
            <div className={cls.paramText}>{children}</div>
        </div>
    );
}

export function Columns({ children }: { children: ReactNode }) {
    return <div className={cls.columns}>{children}</div>;
}

export function Column({ sticky, children }: { sticky?: boolean; children: ReactNode }) {
    return <div className={clsx(cls.column, sticky && cls.sticky)}>{children}</div>;
}

export function Cards({ children }: { children: ReactNode }) {
    return <div className={cls.cards}>{children}</div>;
}

export function Card({ title, href, children }: { title: string; href: string; children: ReactNode }) {
    return (
        <Link to={href} className={cls.card}>
            <span className={cls.cardTitle}>{title}</span>
            <span className={cls.cardText}>{children}</span>
        </Link>
    );
}
