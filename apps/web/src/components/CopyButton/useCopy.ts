import { useEffect, useRef, useState } from 'react';

/** Copy text and say "Copied" for 2 seconds. `copied` holds the key of what was copied last. */
export function useCopy() {
    const [copied, setCopied] = useState<string | null>(null);
    const timer = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    async function copy(key: string, text: string) {
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            return; // No clipboard (http page, old browser): the text is still on screen to select
        }
        setCopied(key);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(null), 2000);
    }

    return { copied, copy };
}
