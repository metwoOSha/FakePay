import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useParams } from 'react-router';
import Icon from '@/components/Icon/Icon';
import { LogoMark } from '@/components/Logo/Logo';
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle';
import UserAvatar, { displayName } from '@/components/UserAvatar/UserAvatar';
import { LINKS } from '@/config/links';
import { useLogout, useMe } from '@/hooks/useAuth';
import { useProjects } from '@/hooks/useProjects';
import { rememberProject } from '@/utils/last-project';
import cls from './DashboardLayout.module.css';
import DashboardSkeleton from './DashboardSkeleton';
import ProjectSwitcher from './ProjectSwitcher';

/** One project's dashboard: the side menu with the project switcher, the page on the right. */
export default function DashboardLayout() {
    const { projectId = '' } = useParams();
    const { data: projects, isPending } = useProjects();
    const { data: user } = useMe();
    const logout = useLogout();
    const [menuOpen, setMenuOpen] = useState(false);
    const project = projects?.find((item) => item.id === projectId);

    useEffect(() => {
        if (project) rememberProject(project.id);
    }, [project]);

    if (isPending) return <DashboardSkeleton />;
    // Someone else's or a deleted project: back to the list
    if (!project) return <Navigate to="/projects" replace />;

    return (
        <div className={cls.shell}>
            <a href="#main" className="skip-link">
                Skip to content
            </a>
            <nav aria-label="Dashboard" className={clsx(cls.nav, menuOpen && cls.open)}>
                <div className={cls.brand}>
                    <Link to="/" className={cls.logo} aria-label="FakePay home">
                        <LogoMark size={24} />
                        <span>FakePay</span>
                    </Link>
                    <button
                        type="button"
                        className={cls.burger}
                        aria-label="Menu"
                        aria-expanded={menuOpen}
                        aria-controls="dashboard-menu"
                        onClick={() => setMenuOpen((value) => !value)}
                    >
                        <Icon name={menuOpen ? 'close' : 'menu'} size={20} />
                    </button>
                </div>

                <div className={cls.collapse}>
                    <ProjectSwitcher current={project} projects={projects ?? []} />
                </div>

                {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- closes the phone menu after a link is followed */}
                <div id="dashboard-menu" className={clsx(cls.collapse, cls.links)} onClick={() => setMenuOpen(false)}>
                    <NavLink to={`/projects/${project.id}/payments`}>Payments</NavLink>
                    <NavLink to={`/projects/${project.id}/webhooks`}>Webhooks</NavLink>
                    <NavLink to={`/projects/${project.id}/settings`}>Settings</NavLink>
                </div>

                <div className={clsx(cls.collapse, cls.footer)}>
                    {user && (
                        <NavLink to="/account" className={cls.account}>
                            <UserAvatar user={user} />
                            <span className={cls.accountText}>
                                <span className={cls.accountName}>{displayName(user)}</span>
                                {user.name && <span className={cls.accountEmail}>{user.email}</span>}
                            </span>
                        </NavLink>
                    )}
                    <ThemeToggle variant="labelled" />
                    <Link to={LINKS.docs}>Docs</Link>
                    <button type="button" onClick={() => logout.mutate()} disabled={logout.isPending}>
                        Log out
                    </button>
                </div>
            </nav>

            <main id="main" className={cls.main}>
                <Outlet context={project} />
            </main>
        </div>
    );
}
