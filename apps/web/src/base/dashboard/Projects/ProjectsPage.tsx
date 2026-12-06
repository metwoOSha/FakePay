import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import Button from '@/components/Button/Button';
import Icon from '@/components/Icon/Icon';
import ProjectAvatar from '@/components/ProjectAvatar/ProjectAvatar';
import Skeleton from '@/components/Skeleton/Skeleton';
import { LINKS } from '@/config/links';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useProjects } from '@/hooks/useProjects';
import type { ProjectWithKey } from '@/types/project.types';
import { formatDate } from '@/utils/format';
import NewProjectDialog from './NewProjectDialog';
import ProjectReady from './ProjectReady';
import cls from './Projects.module.css';

/** All projects of the account; the first visit shows how to create one. ?new=1 opens the dialog. */
export default function ProjectsPage() {
    useDocumentTitle('Projects');
    const { data: projects, isPending, error, refetch } = useProjects();
    const [params, setParams] = useSearchParams();
    const [created, setCreated] = useState<ProjectWithKey | null>(null);
    const dialogOpen = params.get('new') === '1';

    const openDialog = () => setParams({ new: '1' });
    const closeDialog = () => setParams({}, { replace: true });

    if (created) return <ProjectReady project={created} />;

    const dialog = (
        <NewProjectDialog
            open={dialogOpen}
            onClose={closeDialog}
            onCreated={(project) => {
                setParams({}, { replace: true });
                setCreated(project);
            }}
        />
    );

    if (isPending) {
        return (
            <main id="main" className={cls.listPage}>
                <Skeleton width={180} height={32} />
                <Skeleton height={72} />
                <Skeleton height={72} />
            </main>
        );
    }

    if (error) {
        return (
            <main id="main" className={cls.emptyPage}>
                <div className={cls.empty}>
                    <h1 className={cls.h1}>Couldn&apos;t load your projects</h1>
                    <p className={cls.muted}>{error.message}</p>
                    <Button variant="soft" onClick={() => void refetch()}>
                        Try again
                    </Button>
                </div>
            </main>
        );
    }

    if (projects.length === 0) {
        return (
            <main id="main" className={cls.emptyPage}>
                <div className={cls.empty}>
                    <div className={cls.emptyArt} aria-hidden="true">
                        <span className={cls.emptyDashed} />
                        <span className={cls.emptyCard}>
                            <Icon name="plus" size={26} strokeWidth={2.2} />
                        </span>
                    </div>
                    <h1 className={cls.h1}>Create your first project</h1>
                    <p className={cls.muted}>
                        A project is one app that takes payments, like Ticketember or WarmHeart. It gets its own API key, webhook URL and
                        list of payments.
                    </p>
                    <Button onClick={openDialog} className={cls.emptyButton}>
                        <Icon name="plus" size={18} strokeWidth={2.4} />
                        New project
                    </Button>
                    <Link to={LINKS.docs} className={cls.textLink}>
                        How projects work
                    </Link>
                </div>
                {dialog}
            </main>
        );
    }

    return (
        <main id="main" className={cls.listPage}>
            <div className={cls.listHead}>
                <h1 className={cls.h1}>Projects</h1>
                <Button onClick={openDialog} size="sm">
                    <Icon name="plus" size={16} strokeWidth={2.4} />
                    New project
                </Button>
            </div>
            <ul className={cls.list}>
                {projects.map((project) => (
                    <li key={project.id}>
                        <Link to={`/projects/${project.id}/payments`} className={cls.row}>
                            <ProjectAvatar id={project.id} name={project.name} />
                            <span className={cls.rowText}>
                                <span className={cls.strong}>{project.name}</span>
                                <span className={cls.hint}>
                                    {project.apiKeyPrefix} · created {formatDate(project.createdAt)}
                                </span>
                            </span>
                            <Icon name="back" size={18} className={cls.rowArrow} />
                        </Link>
                    </li>
                ))}
            </ul>
            {dialog}
        </main>
    );
}
