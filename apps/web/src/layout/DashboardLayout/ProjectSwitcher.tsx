import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import Icon from '@/components/Icon/Icon';
import ProjectAvatar from '@/components/ProjectAvatar/ProjectAvatar';
import type { Project } from '@/types/project.types';
import cls from './DashboardLayout.module.css';

/** Opens a list of the user's projects; picking one keeps the same section (payments, webhooks, settings). */
export default function ProjectSwitcher({ current, projects }: { current: Project; projects: Project[] }) {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);
    const { pathname } = useLocation();
    const section = pathname.split('/')[3] === 'webhooks' || pathname.split('/')[3] === 'settings' ? pathname.split('/')[3] : 'payments';

    useEffect(() => {
        if (!open) return;
        const close = (event: MouseEvent | KeyboardEvent) => {
            if (event instanceof KeyboardEvent ? event.key === 'Escape' : !box.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', close);
        document.addEventListener('keydown', close);
        return () => {
            document.removeEventListener('mousedown', close);
            document.removeEventListener('keydown', close);
        };
    }, [open]);

    return (
        <div ref={box} className={cls.switcher}>
            <button
                type="button"
                className={cls.switch}
                aria-haspopup="true"
                aria-expanded={open}
                aria-controls="project-menu"
                aria-label={`Project: ${current.name}. Switch project`}
                onClick={() => setOpen((value) => !value)}
            >
                <ProjectAvatar id={current.id} name={current.name} />
                <span className={cls.switchText}>
                    <span className={cls.switchName}>{current.name}</span>
                    <span className={cls.switchHint}>Project</span>
                </span>
                <Icon name="updown" size={16} className={cls.switchIcon} />
            </button>

            {open && (
                <div id="project-menu" className={cls.menu}>
                    <ul aria-label="Projects">
                        {projects.map((project) => (
                            <li key={project.id}>
                                <Link
                                    to={`/projects/${project.id}/${section}`}
                                    className={cls.menuItem}
                                    aria-current={project.id === current.id ? 'page' : undefined}
                                    onClick={() => setOpen(false)}
                                >
                                    <ProjectAvatar id={project.id} name={project.name} size="sm" />
                                    <span className={cls.menuName}>{project.name}</span>
                                    {project.id === current.id && (
                                        <Icon name="check" size={16} strokeWidth={2.5} className={cls.menuCheck} />
                                    )}
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <span className={cls.menuLine} />
                    <Link to="/projects?new=1" className={`${cls.menuItem} ${cls.menuNew}`} onClick={() => setOpen(false)}>
                        <span className={cls.menuPlus} aria-hidden="true">
                            <Icon name="plus" size={14} strokeWidth={2.5} />
                        </span>
                        New project
                    </Link>
                </div>
            )}
        </div>
    );
}
