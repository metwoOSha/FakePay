import { useCallback, useEffect, useRef, useState } from 'react';

const OFFSET = 120;

export function useActiveSection(ids: readonly string[]) {
    const [active, setActive] = useState(ids[0] ?? '');
    const locked = useRef(false);
    const unlockTimer = useRef(0);

    useEffect(() => {
        let frame = 0;

        const update = () => {
            frame = 0;
            if (locked.current || ids.length === 0) return;

            const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
            if (atBottom) {
                setActive(ids[ids.length - 1]);
                return;
            }

            let current = ids[0];
            for (const id of ids) {
                const heading = document.getElementById(id);
                if (heading && heading.getBoundingClientRect().top <= OFFSET) current = id;
            }
            setActive(current);
        };

        const schedule = () => {
            if (!frame) frame = window.requestAnimationFrame(update);
        };

        const unlock = () => {
            window.clearTimeout(unlockTimer.current);
            locked.current = false;
            schedule();
        };

        update();
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        window.addEventListener('scrollend', unlock);
        window.addEventListener('wheel', unlock, { passive: true });
        window.addEventListener('touchstart', unlock, { passive: true });
        window.addEventListener('keydown', unlock);
        return () => {
            window.cancelAnimationFrame(frame);
            window.clearTimeout(unlockTimer.current);
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            window.removeEventListener('scrollend', unlock);
            window.removeEventListener('wheel', unlock);
            window.removeEventListener('touchstart', unlock);
            window.removeEventListener('keydown', unlock);
        };
    }, [ids]);

    const select = useCallback((id: string) => {
        setActive(id);
        locked.current = true;
        window.clearTimeout(unlockTimer.current);
        unlockTimer.current = window.setTimeout(() => {
            locked.current = false;
        }, 1200);
    }, []);

    return { active, select };
}
