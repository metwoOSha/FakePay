import clsx from 'clsx';
import cls from './ProjectAvatar.module.css';

const COLORS = ['inverse', 'pink', 'green', 'orange', 'blue', 'violet'] as const;

/** The same project gets the same color everywhere */
function colorOf(id: string) {
    let hash = 0;
    for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
    return COLORS[Math.abs(hash) % COLORS.length];
}

export default function ProjectAvatar({ id, name, size = 'md' }: { id: string; name: string; size?: 'sm' | 'md' }) {
    return (
        <span aria-hidden="true" className={clsx(cls.avatar, cls[size], cls[colorOf(id)])}>
            {name.trim().charAt(0).toUpperCase() || '?'}
        </span>
    );
}
