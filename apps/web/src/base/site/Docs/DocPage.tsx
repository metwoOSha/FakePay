import clsx from 'clsx';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, type LoaderFunctionArgs, useLoaderData, useLocation } from 'react-router';
import Icon from '@/components/Icon/Icon';
import { DOCS_SOURCE_URL, type DocsSection, docsPath, findLink, neighbours, sectionOf } from '@/config/docs';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useDocsSearch } from '@/store/docs.store';
import { type DocModule, loadDoc, sourcePath } from './content';
import cls from './DocPage.module.css';
import DocsSidebar from './DocsSidebar';
import { mdxComponents } from './mdx/components';
import prose from './mdx/Prose.module.css';
import OnThisPage, { type TocItem } from './OnThisPage';

type LoaderData = { slug: string; doc: DocModule | null };

export async function loader({ params }: LoaderFunctionArgs): Promise<LoaderData> {
    const slug = (params['*'] ?? '').replace(/\/+$/, '');
    const pending = loadDoc(slug);
    return { slug, doc: pending ? await pending : null };
}

function MissingPage() {
    useDocumentTitle('Page not found · FakePay docs');
    return (
        <div className={cls.missing}>
            <h1 className={cls.title}>This page doesn&apos;t exist</h1>
            <p className={cls.lead}>It may have moved. Search the docs with Ctrl K, or start from the beginning.</p>
            <Link to={docsPath('introduction')} className={cls.missingLink}>
                Open the introduction
            </Link>
        </div>
    );
}

function useHeadings(article: React.RefObject<HTMLElement | null>, slug: string) {
    const [items, setItems] = useState<TocItem[]>([]);

    useLayoutEffect(() => {
        const read = () => {
            const headings = article.current?.querySelectorAll<HTMLHeadingElement>('h2[id], h3[id]') ?? [];
            setItems(
                [...headings].map((heading) => ({
                    id: heading.id,
                    title: (heading.textContent ?? '').replace(/#$/, '').trim(),
                    level: heading.tagName === 'H3' ? 3 : 2,
                }))
            );
        };
        read();
    }, [article, slug]);

    return items;
}

function DocsMenu({ section, onClose }: { section: DocsSection; onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        dialog.current?.showModal();
    }, []);

    return (
        <dialog
            ref={dialog}
            className={cls.drawerWrap}
            aria-label="Docs menu"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
        >
            <button type="button" className={cls.backdrop} aria-label="Close the docs menu" tabIndex={-1} onClick={onClose} />
            <div className={cls.drawer}>
                <button type="button" className={cls.drawerClose} aria-label="Close the docs menu" onClick={onClose}>
                    <Icon name="close" />
                </button>
                <DocsSidebar section={section} onNavigate={onClose} />
            </div>
        </dialog>
    );
}

function Page({ slug, doc }: { slug: string; doc: DocModule }) {
    const { frontmatter, default: Content } = doc;
    const section = sectionOf(slug);
    const place = findLink(slug);
    const { previous, next } = neighbours(slug);
    const article = useRef<HTMLElement>(null);
    const headings = useHeadings(article, slug);
    const [menuOpen, setMenuOpen] = useState(false);
    const reference = section === 'reference';
    const openSearch = useDocsSearch((state) => state.setOpen);

    useDocumentTitle(`${frontmatter.title} · FakePay docs`);

    return (
        <div className={clsx(cls.layout, reference && cls.wide)}>
            <div className={cls.menuBar}>
                <button type="button" className={cls.menuButton} aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
                    <Icon name="list" />
                    <span className={cls.menuText}>
                        {place?.group.title ?? 'Docs'} <span className={cls.menuSep}>/</span>{' '}
                        <b>{place?.link.title ?? frontmatter.title}</b>
                    </span>
                </button>
                <button type="button" className={cls.menuSearch} aria-label="Search docs" onClick={() => openSearch(true)}>
                    <Icon name="search" size={18} />
                </button>
            </div>

            {menuOpen && <DocsMenu section={section} onClose={() => setMenuOpen(false)} />}

            <aside className={cls.sideCol}>
                <DocsSidebar section={section} />
            </aside>

            <main id="main" className={cls.main}>
                <nav className={cls.crumbs} aria-label="Breadcrumb">
                    <Link to={docsPath(reference ? 'api' : 'introduction')}>{reference ? 'API reference' : 'Guides'}</Link>
                    {place && (
                        <>
                            <span aria-hidden="true">/</span>
                            <span>{place.group.title}</span>
                        </>
                    )}
                </nav>
                <h1 className={cls.title}>{frontmatter.title}</h1>
                {frontmatter.description && <p className={cls.lead}>{frontmatter.description}</p>}

                <article ref={article} className={prose.prose}>
                    <Content components={mdxComponents} />
                </article>

                <div className={cls.pager}>
                    {previous ? (
                        <Link to={docsPath(previous.slug)} className={cls.pagerLink}>
                            <span className={cls.pagerHint}>Previous</span>
                            <span className={cls.pagerTitle}>{previous.title}</span>
                        </Link>
                    ) : (
                        <span />
                    )}
                    {next && (
                        <Link to={docsPath(next.slug)} className={clsx(cls.pagerLink, cls.pagerNext)}>
                            <span className={cls.pagerHint}>Next</span>
                            <span className={cls.pagerTitle}>{next.title}</span>
                        </Link>
                    )}
                </div>
                <a className={cls.edit} href={`${DOCS_SOURCE_URL}/${sourcePath(slug)}`} target="_blank" rel="noreferrer">
                    Edit this page on GitHub
                </a>
            </main>

            {!reference && (
                <aside className={cls.tocCol}>
                    <OnThisPage key={slug} items={headings} />
                </aside>
            )}
        </div>
    );
}

export default function DocPage() {
    const { slug, doc } = useLoaderData<LoaderData>();
    const { hash } = useLocation();

    useEffect(() => {
        if (!hash) return;
        document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    }, [slug, hash]);

    return doc ? <Page key={slug} slug={slug} doc={doc} /> : <MissingPage />;
}
