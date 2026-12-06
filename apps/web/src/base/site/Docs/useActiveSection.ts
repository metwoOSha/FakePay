import { useCallback, useEffect, useRef, useState } from 'react';

/** A heading counts as current once its top is this far from the top of the window: under the sticky header */
const OFFSET = 120;

/**
 * Which section of the page the reader is in, for "On this page".
 * Reads the heading positions on every scroll, so fast jumps can't skip a section.
 * `select` is for clicks: the clicked item lights up at once and stays while the page scrolls to it.
 */
export function useActiveSection(ids: readonly string[]) {
    const [active, setActive] = useState(ids[0]);
    // While the page scrolls to a clicked section, scrolling past the others must not move the marker
    const lockedUntil = useRef(0);

    useEffect(() => {
        let frame = 0;

        const update = () => {
            frame = 0;
            if (Date.now() < lockedUntil.current) return;

            const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
            if (atBottom) {
                setActive(ids[ids.length - 1]);
                return;
            }

            // The last heading that has reached the top line; above the first one, the first one
            let current = ids[0];
            for (const id of ids) {
                const heading = document.getElementById(id);
                if (heading && heading.getBoundingClientRect().top <= OFFSET) current = id;
            }
            setActive(current);
        };

        const onScroll = () => {
            if (!frame) frame = window.requestAnimationFrame(update);
        };

        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            window.cancelAnimationFrame(frame);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, [ids]);

    const select = useCallback((id: string) => {
        setActive(id);
        // Long enough for a smooth scroll; the next scroll after it puts the marker where the page really is
        lockedUntil.current = Date.now() + 800;
    }, []);

    return { active, select };
}
