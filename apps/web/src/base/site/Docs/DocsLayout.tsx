import { useEffect } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import Icon from '@/components/Icon/Icon';
import SiteHeader from '@/layout/SiteLayout/SiteHeader';
import { useDocsSearch } from '@/store/docs.store';
import cls from './DocsLayout.module.css';
import SearchDialog from './search/SearchDialog';

export default function DocsLayout() {
    const searching = useDocsSearch((state) => state.open);
    const setSearching = useDocsSearch((state) => state.setOpen);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                setSearching(true);
            } else if (event.key === '/' && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) {
                event.preventDefault();
                setSearching(true);
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [setSearching]);

    return (
        <>
            <a href="#main" className="skip-link">
                Skip to content
            </a>
            <SiteHeader
                search={
                    <button type="button" className={cls.search} aria-label="Search docs" onClick={() => setSearching(true)}>
                        <Icon name="search" size={16} />
                        <span className={cls.searchText}>Search docs</span>
                        <kbd className={cls.searchKey}>Ctrl K</kbd>
                    </button>
                }
            />
            <Outlet />
            {searching && <SearchDialog onClose={() => setSearching(false)} />}
            <ScrollRestoration />
        </>
    );
}
