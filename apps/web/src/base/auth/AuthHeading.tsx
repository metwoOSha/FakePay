import type { ReactNode } from 'react';
import cls from './Auth.module.css';

export default function AuthHeading({ title, lead }: { title: string; lead: ReactNode }) {
    return (
        <div className={cls.heading}>
            <h1 className={cls.title}>{title}</h1>
            <p className={cls.lead}>{lead}</p>
        </div>
    );
}
