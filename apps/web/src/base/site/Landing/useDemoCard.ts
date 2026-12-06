import { useEffect, useRef, useState } from 'react';

type Phase = 'waiting' | 'typing' | 'paid';

const TYPED = 12; // the last 4 digits stay hidden, so no real card ever shows up

/** Hover or tap the card: random digits get typed in, then it gets stamped PAID. Leaving resets it. */
export function useDemoCard() {
    const [phase, setPhase] = useState<Phase>('waiting');
    const [digits, setDigits] = useState('');
    const [shown, setShown] = useState(0);
    const timers = useRef<{ type?: number; pay?: number }>({});

    const stop = () => {
        window.clearInterval(timers.current.type);
        window.clearTimeout(timers.current.pay);
    };

    useEffect(() => stop, []);

    function start() {
        if (phase !== 'waiting') return;
        stop();
        let next = Math.random() < 0.5 ? '4' : '5';
        while (next.length < TYPED) next += Math.floor(Math.random() * 10);
        setDigits(next);
        setShown(0);
        setPhase('typing');

        let count = 0;
        timers.current.type = window.setInterval(() => {
            count += 1;
            setShown(count);
            if (count >= TYPED) {
                window.clearInterval(timers.current.type);
                timers.current.pay = window.setTimeout(() => setPhase('paid'), 450);
            }
        }, 55);
    }

    function reset() {
        stop();
        setPhase('waiting');
        setDigits('');
        setShown(0);
    }

    const typed = digits.slice(0, shown);
    const number = `${(typed + '•'.repeat(TYPED - typed.length)).match(/.{4}/g)!.join(' ')} ••••`;
    const brand = typed[0] === '4' ? 'VISA' : typed[0] === '5' ? 'Mastercard' : '';

    return { phase, number, brand, start, reset };
}
