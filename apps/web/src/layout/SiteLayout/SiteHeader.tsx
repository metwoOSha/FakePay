import clsx from 'clsx';
import { useState } from 'react';
import { NavLink } from 'react-router';
import Button from '@/components/Button/Button';
import Icon from '@/components/Icon/Icon';
import Logo from '@/components/Logo/Logo';
import PageContainer from '@/components/PageContainer/PageContainer';
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle';
import { LINKS } from '@/config/links';
import { useMe } from '@/hooks/useAuth';
import cls from './SiteLayout.module.css';

function NavItems() {
    return (
        <>
            <NavLink to={LINKS.docs}>Docs</NavLink>
            <a href={LINKS.apiReference}>API reference</a>
            <a href={LINKS.github}>GitHub</a>
        </>
    );
}

export default function SiteHeader() {
    const { data: user } = useMe();
    const [open, setOpen] = useState(false);
    return (
        <header className={cls.header}>
            <PageContainer className={cls.bar}>
                <Logo />
                <nav className={clsx(cls.nav, cls.hideMd)} aria-label="Main">
                    <NavItems />
                </nav>
                <div className={cls.actions}>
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
