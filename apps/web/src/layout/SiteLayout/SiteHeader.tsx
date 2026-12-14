import clsx from 'clsx';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import Button from '@/components/Button/Button';
import Icon from '@/components/Icon/Icon';
import Logo from '@/components/Logo/Logo';
import PageContainer from '@/components/PageContainer/PageContainer';
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle';
import { LINKS } from '@/config/links';
import { useMe } from '@/hooks/useAuth';
import cls from './SiteLayout.module.css';

function NavItems() {
    const { pathname } = useLocation();
    const inReference = pathname === LINKS.apiReference || pathname.startsWith(`${LINKS.apiReference}/`);
    const inDocs = pathname.startsWith(LINKS.docs) && !inReference;

    return (
        <>
            <Link to={LINKS.docs} aria-current={inDocs ? 'page' : undefined}>
                Docs
            </Link>
            <Link to={LINKS.apiReference} aria-current={inReference ? 'page' : undefined}>
                API reference
            </Link>
            <a href={LINKS.github}>GitHub</a>
        </>
    );
}

export default function SiteHeader({ search }: { search?: ReactNode }) {
    const { data: user } = useMe();
    const [open, setOpen] = useState(false);
    const headerRef = useRef<HTMLElement>(null);

    // The open menu closes with Escape or a tap anywhere outside the header
    useEffect(() => {
        if (!open) return;

        const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
        const onPointer = (event: PointerEvent) => {
            if (!headerRef.current?.contains(event.target as Node)) setOpen(false);
        };

        document.addEventListener('keydown', onKey);
        document.addEventListener('pointerdown', onPointer);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('pointerdown', onPointer);
        };
    }, [open]);

    return (
        <header ref={headerRef} className={cls.header}>
            <PageContainer className={cls.bar}>
                <Logo />
                <nav className={clsx(cls.nav, cls.hideMd)} aria-label="Main">
                    <NavItems />
                </nav>
                <div className={cls.actions}>
                    {search}
                    <span className={cls.hideXs}>
                        <ThemeToggle />
                    </span>
                    {user ? (
                        <Button href={LINKS.dashboard} size="sm">
                            Dashboard
                        </Button>
                    ) : (
                        <>
                            <Button href={LINKS.login} variant="soft" size="sm" className={clsx(cls.ghost, cls.hideSm)}>
                                Log in
                            </Button>
                            <Button href={LINKS.signup} size="sm">
                                Sign up
                            </Button>
                        </>
                    )}
                    <button
                        type="button"
                        className={cls.burger}
                        aria-label="Menu"
                        aria-expanded={open}
                        aria-controls="site-menu"
                        onClick={() => setOpen((value) => !value)}
                    >
                        <Icon name={open ? 'close' : 'menu'} />
                    </button>
                </div>
            </PageContainer>
            {open && (
                // Any link inside closes the menu
                // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
                <nav id="site-menu" className={cls.menu} aria-label="Main" onClick={() => setOpen(false)}>
                    <NavItems />
                    {!user && <NavLink to={LINKS.login}>Log in</NavLink>}
                    {/* On the smallest phones the theme switch lives here, the header has no room for it */}
                    <span className={cls.showXs}>
                        <ThemeToggle variant="labelled" />
                    </span>
                </nav>
            )}
        </header>
    );
}
