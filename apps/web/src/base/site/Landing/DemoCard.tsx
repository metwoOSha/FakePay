import clsx from 'clsx';
import { useSyncExternalStore } from 'react';
import Icon from '@/components/Icon/Icon';
import PlasticCard from '@/components/PlasticCard/PlasticCard';
import cls from './DemoCard.module.css';
import { useDemoCard } from './useDemoCard';

const touchQuery = '(hover: none)';
const subscribe = (onChange: () => void) => {
    const media = window.matchMedia(touchQuery);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
};

export default function DemoCard() {
    const { phase, number, brand, start, reset } = useDemoCard();
    const touch = useSyncExternalStore(subscribe, () => window.matchMedia(touchQuery).matches);
    const paid = phase === 'paid';

    const hint = paid
        ? 'Paid with a random card. Nothing was charged.'
        : phase === 'typing'
          ? 'Paying with a random card…'
          : `${touch ? 'Tap' : 'Hover'} the card to pay with a random one`;

    return (
        <div className={cls.demo}>
            <div className={cls.glow} aria-hidden="true" />
            <button
                type="button"
                className={cls.stage}
                aria-label="Pay with a random card"
                aria-describedby="card-hint"
                onClick={start}
                onMouseEnter={start}
                onMouseLeave={reset}
                onBlur={reset}
            >
                <span className={cls.back} aria-hidden="true" />
                <PlasticCard size="lg" number={number} brand={brand} className={cls.front}>
                    {paid && <span className={cls.stamp}>PAID</span>}
                </PlasticCard>
            </button>

            <p className={clsx(cls.hint, paid && cls.hintPaid)}>
                <Icon name="pointer" size={16} />
                <span id="card-hint" aria-live="polite">
                    {hint}
                </span>
            </p>

            {paid && (
                <div className={cls.toast}>
                    <span className={cls.toastIcon}>
                        <Icon name="check" size={15} strokeWidth={2.6} />
                    </span>
                    <span>
                        Webhook sent: <span className="mono">payment.succeeded</span> <span className={cls.muted}>· 200 OK · 84 ms</span>
                    </span>
                </div>
            )}
        </div>
    );
}
