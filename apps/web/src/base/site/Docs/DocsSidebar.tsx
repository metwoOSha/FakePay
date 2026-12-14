import clsx from 'clsx';
import { Link, NavLink } from 'react-router';
import { type DocsSection, docsPath, groupsOf } from '@/config/docs';
import cls from './DocsSidebar.module.css';
import { Method } from './mdx/Blocks';

export default function DocsSidebar({ section, onNavigate }: { section: DocsSection; onNavigate?: () => void }) {
    return (
        <nav className={cls.nav} aria-label={section === 'reference' ? 'API reference' : 'Guides'}>
            <div className={cls.switch}>
                <Link to={docsPath('introduction')} className={clsx(section === 'guides' && cls.on)} onClick={onNavigate}>
                    Guides
                </Link>
                <Link to={docsPath('api')} className={clsx(section === 'reference' && cls.on)} onClick={onNavigate}>
                    API reference
                </Link>
            </div>
            {groupsOf(section).map((group) => (
                <div key={group.title} className={cls.group}>
                    <span className={cls.groupTitle}>{group.title}</span>
                    {group.links.map((link) => (
                        <NavLink key={link.slug} to={docsPath(link.slug)} end onClick={onNavigate}>
                            {section === 'reference' && (link.method ? <Method method={link.method} /> : <span className={cls.noMethod} />)}
                            <span>{link.title}</span>
                        </NavLink>
                    ))}
                </div>
            ))}
        </nav>
    );
}
