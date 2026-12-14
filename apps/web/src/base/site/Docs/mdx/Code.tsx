import clsx from 'clsx';
import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import CopyButton from '@/components/CopyButton/CopyButton';
import { type TabGroup, useDocsTabs } from '@/store/docs.store';
import cls from './Code.module.css';

const LANGUAGE_NAMES: Record<string, string> = {
    bash: 'Terminal',
    javascript: 'JavaScript',
    typescript: 'TypeScript',
    tsx: 'TypeScript',
    python: 'Python',
    php: 'PHP',
    go: 'Go',
    java: 'Java',
    csharp: 'C#',
    ruby: 'Ruby',
    json: 'JSON',
    http: 'HTTP',
    ini: '.env',
    text: 'Text',
};

type PreProps = {
    'data-title'?: string;
    'data-file'?: string;
    'data-status'?: string;
    'data-tab'?: string;
    'data-language'?: string;
    className?: string;
    children?: ReactNode;
};

function textOf(node: ReactNode): string {
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(textOf).join('');
    if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
    return '';
}

function Status({ value }: { value: string }) {
    const ok = value.startsWith('2');
    return <span className={clsx(cls.status, ok ? cls.ok : cls.error)}>{value}</span>;
}

function Body({ children, label }: { children: ReactNode; label: string }) {
    return (
        <pre className={cls.pre} aria-label={label}>
            {children}
        </pre>
    );
}

export function CodeBlock(props: PreProps) {
    const language = props['data-language'] ?? 'text';
    const label = props['data-title'] ?? props['data-file'] ?? LANGUAGE_NAMES[language] ?? language;
    const text = textOf(props.children).replace(/\n$/, '');

    return (
        <div className={cls.box}>
            <div className={cls.head}>
                <span className={cls.label}>{label}</span>
                {props['data-status'] && <Status value={props['data-status']} />}
                <CopyButton text={text} label={`Copy ${label}`} tone="code" className={cls.copy} />
            </div>
            <Body label={label}>{props.children}</Body>
        </div>
    );
}

type Tab = { key: string; title: string; file?: string; status?: string; element: ReactElement<PreProps> };

function unwrap(children: ReactNode): ReactNode[] {
    return Children.toArray(children).flatMap((child) =>
        isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment ? unwrap(child.props.children) : [child]
    );
}

function tabsOf(children: ReactNode): Tab[] {
    return unwrap(children)
        .filter((child): child is ReactElement<PreProps> => isValidElement<PreProps>(child))
        .map((element) => {
            const language = element.props['data-language'] ?? 'text';
            return {
                key: element.props['data-tab'] ?? language,
                title: element.props['data-title'] ?? LANGUAGE_NAMES[language] ?? language,
                file: element.props['data-file'],
                status: element.props['data-status'],
                element,
            };
        });
}

export function CodeTabs({ group = 'lang', label = 'Language', children }: { group?: TabGroup; label?: string; children: ReactNode }) {
    const tabs = tabsOf(children);
    const stored = useDocsTabs((state) => state.tabs[group]);
    const pick = useDocsTabs((state) => state.pick);
    const current = tabs.find((tab) => tab.key === stored) ?? tabs[0];

    if (!current) return null;

    const text = textOf(current.element.props.children).replace(/\n$/, '');

    return (
        <div className={cls.box}>
            <div className={cls.head}>
                <div className={cls.tabs} role="tablist" aria-label={label}>
                    {tabs.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            role="tab"
                            aria-selected={tab === current}
                            className={cls.tab}
                            onClick={() => pick(group, tab.key)}
                        >
                            {tab.title}
                        </button>
                    ))}
                </div>
                {current.file && <span className={clsx(cls.label, cls.file)}>{current.file}</span>}
                {current.status && <Status value={current.status} />}
                <CopyButton text={text} label={`Copy ${current.title} code`} tone="code" className={cls.copy} />
            </div>
            <div role="tabpanel" aria-label={current.title}>
                <Body label={current.title}>{current.element.props.children}</Body>
            </div>
        </div>
    );
}
