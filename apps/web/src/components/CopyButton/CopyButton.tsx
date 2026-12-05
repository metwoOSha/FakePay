import clsx from 'clsx';
import Icon from '@/components/Icon/Icon';
import cls from './CopyButton.module.css';
import { useCopy } from './useCopy';

type Props = {
    text: string;
    /** What gets copied, for screen readers and the tooltip, e.g. "Copy API key" */
    label?: string;
    /** surface: on cards. code: in the header of a dark code block. */
    tone?: 'surface' | 'code';
    className?: string;
};

/** The copy icon used everywhere. Turns into a check for 2 seconds; a live region says it worked. */
export default function CopyButton({ text, label = 'Copy', tone = 'surface', className }: Props) {
    const { copied, copy } = useCopy();
    const done = copied !== null;

    return (
        <>
            <button
                type="button"
                className={clsx(cls.copy, cls[tone], done && cls.done, className)}
                aria-label={label}
                title={done ? 'Copied' : label}
                onClick={() => void copy('value', text)}
            >
                <Icon name={done ? 'check' : 'copy'} size={18} strokeWidth={done ? 2.6 : 2} />
            </button>
            <output className="visually-hidden" aria-live="polite">
                {done ? 'Copied to clipboard.' : ''}
            </output>
        </>
    );
}
