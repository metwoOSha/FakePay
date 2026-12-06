import clsx from 'clsx';
import type { CSSProperties } from 'react';
import cls from './Skeleton.module.css';

/** A grey pulsing block in place of content that is loading */
export default function Skeleton({
    width,
    height = 14,
    round,
    className,
}: {
    width?: CSSProperties['width'];
    height?: number;
    round?: boolean;
    className?: string;
}) {
    return <span aria-hidden="true" className={clsx(cls.skeleton, round && cls.round, className)} style={{ width, height }} />;
}

/** Rows of a table that is loading */
export function SkeletonRows({ rows = 6, label = 'Loading…' }: { rows?: number; label?: string }) {
    return (
        <output className={cls.rows}>
            <span className="visually-hidden">{label}</span>
            {Array.from({ length: rows }, (_, i) => (
                <div key={i} className={cls.row}>
                    <Skeleton />
                    <Skeleton width="70%" />
                    <Skeleton />
                    <Skeleton width="80%" />
                    <Skeleton />
                </div>
            ))}
        </output>
    );
}
