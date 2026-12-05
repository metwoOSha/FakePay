import clsx from 'clsx';
import type { ReactNode } from 'react';
import { useCopy } from '@/components/CopyButton/useCopy';
import cls from './CodeBlock.module.css';

type Props = {
    /** File name or caption in the header */
    title?: string;
    /** Plain text for the Copy button; the shown code can be highlighted JSX */
    copyText?: string;
    copyLabel?: string;
    className?: string;
    children: ReactNode;
};

/** Dark code box in both themes. Wrap lines in <Line>, highlight with <Key>, <Str>, <Comment>. */
export default function CodeBlock({ title, copyText, copyLabel = 'Copy', className, children }: Props) {
    const { copied, copy } = useCopy();

    return (
        <div className={clsx(cls.box, className)}>
            {(title || copyText) && (
                <div className={cls.head}>
                    <span>{title}</span>
                    {copyText && (
                        <button type="button" className={cls.copy} onClick={() => void copy('code', copyText)}>
                            {copied ? 'Copied' : copyLabel}
                        </button>
                    )}
                </div>
            )}
            {/* Scrolls sideways on phones, so it takes focus for the keyboard */}
            {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
            <pre className={cls.code} tabIndex={0}>
                {children}
            </pre>
            <output className="visually-hidden" aria-live="polite">
                {copied ? 'Copied to clipboard.' : ''}
            </output>
        </div>
    );
}

/** One line; `indent` is in characters */
export function Line({ indent = 0, children }: { indent?: number; children?: ReactNode }) {
    return (
        <span className={cls.line} style={indent ? { paddingLeft: `${indent}ch` } : undefined}>
            {children ?? ' '}
        </span>
    );
}

export const Key = ({ children }: { children: ReactNode }) => <span className={cls.key}>{children}</span>;
export const Str = ({ children }: { children: ReactNode }) => <span className={cls.str}>{children}</span>;
export const Comment = ({ children }: { children: ReactNode }) => <span className={cls.comment}>{children}</span>;
