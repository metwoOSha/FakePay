import clsx from 'clsx';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import cls from './DocPage.module.css';
import { useActiveSection } from './useActiveSection';

export type TocItem = { id: string; title: string; level: 2 | 3 };

export default function OnThisPage({ items }: { items: TocItem[] }) {
    const ids = useMemo(() => items.map((item) => item.id), [items]);
    const { active, select } = useActiveSection(ids);
    const links = useRef(new Map<string, HTMLAnchorElement>());
    const [marker, setMarker] = useState<{ top: number; height: number } | null>(null);

    useLayoutEffect(() => {
        const measure = () => {
            const link = links.current.get(active);
            setMarker(link ? { top: link.offsetTop, height: link.offsetHeight } : null);
        };
        measure();
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
    }, [active, items]);

    if (items.length === 0) return null;

    return (
        <nav className={cls.toc} aria-label="On this page">
            <span className={cls.tocTitle}>On this page</span>
            <div className={cls.tocList}>
                {marker && (
                    <span
                        aria-hidden="true"
                        className={cls.tocMarker}
                        style={{ transform: `translateY(${marker.top}px)`, height: marker.height }}
                    />
                )}
                {items.map((item) => (
                    <a
                        key={item.id}
                        ref={(element) => {
                            if (element) links.current.set(item.id, element);
                            else links.current.delete(item.id);
                        }}
                        href={`#${item.id}`}
                        className={clsx(item.level === 3 && cls.tocSub, active === item.id && cls.tocActive)}
                        aria-current={active === item.id ? 'location' : undefined}
                        onClick={() => select(item.id)}
                    >
                        {item.title}
                    </a>
                ))}
            </div>
        </nav>
    );
}
