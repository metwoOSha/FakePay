import { zodResolver } from '@hookform/resolvers/zod';
import clsx from 'clsx';
import { useForm, useWatch } from 'react-hook-form';
import { ApiError } from '@/api/http';
import Button from '@/components/Button/Button';
import Icon from '@/components/Icon/Icon';
import Notice from '@/components/Notice/Notice';
import { usePay } from '@/hooks/useCheckout';
import { type CardFormValues, cardSchema, formatExpiry, groupCardNumber } from '@/schemas/card.schema';
import type { CardErrors, Checkout } from '@/types/checkout.types';
import { formatMoney } from '@/utils/format';
import cls from './Checkout.module.css';

const FIELDS = ['number', 'expiry', 'cvc', 'name'] as const;

export default function CardForm({ checkout }: { checkout: Checkout }) {
    const pay = usePay(checkout.id);
    const {
        register,
        handleSubmit,
        setValue,
        control,
        formState: { errors },
    } = useForm<CardFormValues>({ resolver: zodResolver(cardSchema), defaultValues: { number: '', expiry: '', cvc: '', name: '' } });

    const amount = formatMoney(checkout.amount, checkout.currency);
    const busy = pay.isPending || pay.isSuccess;
    // The server checks the same rules; its answer shows up the same way
    const serverErrors =
        pay.error instanceof ApiError && pay.error.status === 422 ? ((pay.error.body as { errors?: CardErrors }).errors ?? {}) : {};
    const messages = FIELDS.map((field) => errors[field]?.message ?? serverErrors[field]).filter(Boolean);
    const bad = (field: (typeof FIELDS)[number]) => Boolean(errors[field] ?? serverErrors[field]);
    const lostConnection = pay.error instanceof ApiError && pay.error.status === 0;

    const digits = useWatch({ control, name: 'number' }).replace(/\D/g, '');
    const brand = digits.startsWith('4') ? 'VISA' : /^5[1-5]/.test(digits) || /^2[2-7]/.test(digits) ? 'MC' : '';

    const described = (field: (typeof FIELDS)[number]) => (bad(field) ? 'card-errors' : undefined);

    return (
        <form className={cls.form} noValidate onSubmit={handleSubmit((values) => pay.mutate(values))}>
            <h1 className="visually-hidden">
                Pay {amount} to {checkout.project.name}
            </h1>

            <div className={clsx(cls.group, (bad('number') || bad('expiry') || bad('cvc')) && cls.bad)}>
                <div className={clsx(cls.cell, cls.numberCell)}>
                    <div className={cls.cellText}>
                        <label htmlFor="card-number">Card number</label>
                        <input
                            id="card-number"
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="0000 0000 0000 0000"
                            className={cls.digits}
                            disabled={busy}
                            aria-invalid={bad('number') || undefined}
                            aria-describedby={described('number')}
                            {...register('number', { onChange: (event) => setValue('number', groupCardNumber(event.target.value)) })}
                        />
                    </div>
                    {brand && <span className={cls.brand}>{brand}</span>}
                </div>
                <div className={cls.split}>
                    <div className={cls.cell}>
                        <label htmlFor="card-expiry">Expiry</label>
                        <input
                            id="card-expiry"
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="MM / YY"
                            className={cls.digits}
                            disabled={busy}
                            aria-invalid={bad('expiry') || undefined}
                            aria-describedby={described('expiry')}
                            {...register('expiry', { onChange: (event) => setValue('expiry', formatExpiry(event.target.value)) })}
                        />
                    </div>
                    <div className={cls.cell}>
                        <label htmlFor="card-cvc">CVC</label>
                        <input
                            id="card-cvc"
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="000"
                            maxLength={3}
                            className={cls.digits}
                            disabled={busy}
                            aria-invalid={bad('cvc') || undefined}
                            aria-describedby={described('cvc')}
                            {...register('cvc', {
                                onChange: (event) => setValue('cvc', event.target.value.replace(/\D/g, '').slice(0, 3)),
                            })}
                        />
                    </div>
                </div>
            </div>

            <div className={clsx(cls.group, bad('name') && cls.bad)}>
                <div className={cls.cell}>
                    <label htmlFor="card-name">Name on card</label>
                    <input
                        id="card-name"
                        autoComplete="off"
                        placeholder="Any name"
                        disabled={busy}
                        aria-invalid={bad('name') || undefined}
                        aria-describedby={described('name')}
                        {...register('name')}
                    />
                </div>
            </div>

            {messages.length > 0 && (
                <ul id="card-errors" role="alert" className={cls.errors}>
                    {messages.map((message) => (
                        <li key={message}>{message}</li>
                    ))}
                </ul>
            )}

            {lostConnection && <Notice tone="danger">Couldn&apos;t reach FakePay. Check your connection and press Pay again.</Notice>}
            {pay.error instanceof ApiError && ![0, 409, 422].includes(pay.error.status) && (
                <Notice tone="danger">{pay.error.message}</Notice>
            )}

            <Button type="submit" size="lg" block loading={busy}>
                {busy ? 'Paying…' : `Pay ${amount}`}
            </Button>
            <a href={checkout.cancelUrl} className={cls.backLink}>
                <Icon name="back" size={16} />
                Back to {checkout.project.name}
            </a>
        </form>
    );
}
