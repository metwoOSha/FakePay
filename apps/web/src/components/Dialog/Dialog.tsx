import clsx from 'clsx';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import cls from './Dialog.module.css';

type Props = {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: ReactNode;
    /** top: under the header, for forms. center: for confirmations. */
    position?: 'top' | 'center';
    children: ReactNode;
};

/**
 * A native <dialog> opened with showModal(): it sits in the top layer, keeps focus inside
 * and closes on Escape without extra code.
 */
export default function Dialog({ open, onClose, title, description, position = 'center', children }: Props) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        // Escape closes it from the keyboard; the click handler only adds closing by the backdrop
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
        <dialog
            ref={ref}
            className={clsx(cls.dialog, cls[position])}
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            onClose={onClose}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                // A click on the backdrop lands on the <dialog> itself
                if (event.target === event.currentTarget) onClose();
            }}
        >
            {open && (
                <div className={cls.body}>
                    <div className={cls.head}>
                        <h2 id={titleId} className={cls.title}>
                            {title}
                        </h2>
                        {description && (
                            <p id={descriptionId} className={cls.description}>
                                {description}
                            </p>
                        )}
                    </div>
                    {children}
                </div>
            )}
        </dialog>
    );
}
