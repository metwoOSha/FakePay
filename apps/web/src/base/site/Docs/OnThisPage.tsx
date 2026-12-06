import clsx from 'clsx';
import { useLayoutEffect, useRef, useState } from 'react';
import cls from './Docs.module.css';
import { useActiveSection } from './useActiveSection';

type Section = { id: string; title: string };

/** "On this page": the marker slides to the section being read */
export default function OnThisPage({ sections }: { sections: readonly Section[] }) {
    const [ids] = useState(() => sections.map((section) => section.id));
    const { active, select } = useActiveSection(ids);
    const links = useRef(new Map<string, HTMLAnchorElement>());
    const [marker, setMarker] = useState<{ top: number; height: number } | null>(null);

    // Measure the active link, so the marker can move to it
    useLayoutEffect(() => {
        const measure = () => {
            const link = links.current.get(active);
            if (link) setMarker({ top: link.offsetTop, height: link.offsetHeight });
        };
        measure();
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
    }, [active]);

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
                {sections.map((section) => (
                    <a
                        key={section.id}
                        ref={(element) => {
                            if (element) links.current.set(section.id, element);
                            else links.current.delete(section.id);
                        }}
                        href={`#${section.id}`}
                        className={clsx(active === section.id && cls.tocActive)}
                        aria-current={active === section.id ? 'location' : undefined}
                        onClick={() => select(section.id)}
                    >
                        {section.title}
                    </a>
                ))}
            </div>
        </nav>
    );
}
