import clsx from 'clsx';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Icon from '@/components/Icon/Icon';
import { docsPath } from '@/config/docs';
import cls from './SearchDialog.module.css';
import { loadIndex, search, type SearchEntry, type SearchHit } from './searchIndex';

function highlight(text: string, query: string): ReactNode {
    const word = query.trim().split(/\s+/)[0];
    if (!word) return text;
    const at = text.toLowerCase().indexOf(word.toLowerCase());
    if (at === -1) return text;
    return (
        <>
            {text.slice(0, at)}
            <mark>{text.slice(at, at + word.length)}</mark>
            {text.slice(at + word.length)}
        </>
    );
}

const hrefOf = (hit: SearchHit) => `${docsPath(hit.slug)}${hit.anchor ? `#${hit.anchor}` : ''}`;

export default function SearchDialog({ onClose }: { onClose: () => void }) {
    const navigate = useNavigate();
    const dialog = useRef<HTMLDialogElement>(null);
    const list = useRef<HTMLDivElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const [entries, setEntries] = useState<SearchEntry[] | null>(null);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);

    useEffect(() => {
        dialog.current?.showModal();
        input.current?.focus();
        let alive = true;
        void loadIndex().then((loaded) => alive && setEntries(loaded));
        return () => {
            alive = false;
        };
    }, []);

    const hits = useMemo(() => (entries ? search(entries, query) : []), [entries, query]);
    const groups = useMemo(
        () => [
            { title: 'Guides', hits: hits.filter((hit) => hit.section === 'guides') },
            { title: 'API reference', hits: hits.filter((hit) => hit.section === 'reference') },
        ],
        [hits]
    );
    const ordered = useMemo(() => groups.flatMap((group) => group.hits), [groups]);

    useEffect(() => {
        list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    const open = (hit: SearchHit) => {
        onClose();
        void navigate(hrefOf(hit));
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive((value) => Math.min(value + 1, ordered.length - 1));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive((value) => Math.max(value - 1, 0));
        } else if (event.key === 'Enter' && ordered[active]) {
            event.preventDefault();
            open(ordered[active]);
        }
    };

    const typed = query.trim();

    return (
        <dialog
            ref={dialog}
            className={cls.wrap}
            aria-label="Search docs"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <button type="button" className={cls.backdrop} aria-label="Close search" tabIndex={-1} onClick={onClose} />
            <div className={cls.panel}>
                <label className={cls.field}>
                    <Icon name="search" />
                    <input
                        ref={input}
                        type="text"
                        value={query}
                        placeholder="Search guides and the API reference"
                        aria-label="Search docs"
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setActive(0);
                        }}
                        onKeyDown={onKeyDown}
                    />
                    <kbd className={cls.key}>Esc</kbd>
                </label>
                <div ref={list} className={cls.results}>
                    <p className="visually-hidden" aria-live="polite">
                        {typed && entries ? `${ordered.length} results` : ''}
                    </p>
                    {typed === '' && <p className={cls.empty}>Type to search, e.g. “signature”, “refund” or “idempotency”.</p>}
                    {typed !== '' && entries && ordered.length === 0 && (
                        <p className={cls.empty}>Nothing found for “{typed}”. Try another word.</p>
                    )}
                    {groups.map(
                        (group) =>
                            group.hits.length > 0 && (
                                <section key={group.title} className={cls.group} aria-label={group.title}>
                                    <h2 className={cls.groupTitle}>{group.title}</h2>
                                    <ul className={cls.hits}>
                                        {group.hits.map((hit) => {
                                            const index = ordered.indexOf(hit);
                                            return (
                                                <li key={`${hit.slug}#${hit.anchor ?? ''}`}>
                                                    <Link
                                                        to={hrefOf(hit)}
                                                        data-active={index === active}
                                                        className={clsx(cls.hit, index === active && cls.active)}
                                                        onMouseMove={() => setActive(index)}
                                                        onClick={onClose}
                                                    >
                                                        <span className={cls.hitTitle}>
                                                            {highlight(hit.heading ?? hit.page, query)}
                                                            {hit.heading && <span className={cls.hitPage}> · {hit.page}</span>}
                                                        </span>
                                                        <span className={cls.hitText}>{highlight(hit.snippet, query)}</span>
                                                    </Link>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </section>
                            )
                    )}
                </div>
                <div className={cls.foot}>
                    <span>
                        <kbd>↑</kbd> <kbd>↓</kbd> to move
                    </span>
                    <span>
                        <kbd>Enter</kbd> to open
                    </span>
                    <span>
                        <kbd>Esc</kbd> to close
                    </span>
                </div>
            </div>
        </dialog>
    );
}
