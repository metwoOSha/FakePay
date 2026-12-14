import { Link } from 'react-router';
import { LogoMark } from '@/components/Logo/Logo';
import PageContainer from '@/components/PageContainer/PageContainer';
import { LINKS } from '@/config/links';
import cls from './SiteLayout.module.css';

export default function SiteFooter() {
    return (
        <footer className={cls.footer}>
            <PageContainer className={cls.foot}>
                <span className={cls.brand}>
                    <LogoMark size={18} />
                    <b>FakePay</b>
                </span>
                <span>A demo payment provider. Not a bank, holds no money.</span>
                <nav aria-label="Footer" className={cls.footNav}>
                    <Link to={LINKS.docs}>Docs</Link>
                    <Link to={LINKS.apiReference}>API reference</Link>
                    <a href={LINKS.github}>GitHub</a>
                </nav>
            </PageContainer>
        </footer>
    );
}
