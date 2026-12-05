import clsx from 'clsx';
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import cls from './Field.module.css';

type Props = {
    label: string;
    /** Red text under the field; also marks the field invalid */
    error?: string;
    /** Grey text under the field when there is no error */
    hint?: ReactNode;
    /** Red border without its own message, e.g. when one alert above explains it */
    invalid?: boolean;
    /** Something on the right inside the box, e.g. a show-password button */
    trailing?: ReactNode;
    /** Ids of other elements that describe this field, e.g. a form-level alert */
    describedBy?: string;
} & InputHTMLAttributes<HTMLInputElement>;

/** A bordered box with a small label on top of the input, as on the checkout page. */
const Field = forwardRef<HTMLInputElement, Props>(function Field(
    { label, error, hint, invalid, trailing, describedBy, id, className, ...rest },
    ref
) {
    const auto = useId();
    const inputId = id ?? auto;
    const noteId = `${inputId}-note`;
    const bad = Boolean(error) || invalid;
    const note = error ?? hint;

    return (
        <div className={clsx(cls.wrap, className)}>
            <div className={clsx(cls.box, bad && cls.bad)}>
                <div className={cls.cell}>
                    <label htmlFor={inputId}>{label}</label>
                    <input
                        ref={ref}
                        id={inputId}
                        aria-invalid={bad || undefined}
                        aria-describedby={clsx(note && noteId, describedBy) || undefined}
                        {...rest}
                    />
                </div>
                {trailing}
            </div>
            {note && (
                <span id={noteId} className={clsx(cls.note, error && cls.error)} role={error ? 'alert' : undefined}>
                    {note}
                </span>
            )}
        </div>
    );
});

export default Field;
