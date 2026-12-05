import { useEffect, useState } from 'react';

/** Whole seconds left until `until`, updated every second; 0 once it has passed */
export function useCountdown(until: string | undefined) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!until) return;
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, [until]);

    return until ? Math.max(0, Math.ceil((new Date(until).getTime() - now) / 1000)) : 0;
}

/** 872 → "14:32", 4000 → "1:06:40" */
export function formatSeconds(total: number) {
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = String(total % 60).padStart(2, '0');
    return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}
