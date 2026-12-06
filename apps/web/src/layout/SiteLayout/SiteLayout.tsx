import { Outlet } from 'react-router';
import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';

/** Public pages: landing and docs */
export default function SiteLayout({ footer = true }: { footer?: boolean }) {
    return (
        <>
            <a href="#main" className="skip-link">
                Skip to content
            </a>
            <SiteHeader />
            <Outlet />
            {footer && <SiteFooter />}
        </>
    );
}
