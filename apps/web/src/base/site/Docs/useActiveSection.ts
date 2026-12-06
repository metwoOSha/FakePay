import { useEffect, useState } from 'react';

/** The id of the section heading nearest the top of the screen, for "On this page" */
export function useActiveSection(ids: readonly string[]) {
    const [active, setActive] = useState(ids[0]);

    useEffect(() => {
        const headings = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible[0]) setActive(visible[0].target.id);
            },
            // A heading counts once it is in the top third, under the sticky header
            { rootMargin: '-80px 0px -66% 0px' }
        );
        headings.forEach((heading) => observer.observe(heading));
        return () => observer.disconnect();
    }, [ids]);

    return active;
}
