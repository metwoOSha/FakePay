import Button from '@/components/Button/Button';
import Icon from '@/components/Icon/Icon';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import cls from './NotFound.module.css';

export default function NotFound() {
    useDocumentTitle('Page not found');

    return (
        <main id="main" className={cls.page}>
            <span className={cls.icon}>
                <Icon name="search" size={34} />
            </span>
            <h1 className={cls.title}>Page not found</h1>
            <p className={cls.text}>This address doesn&apos;t match any page. It may have moved, or there is a typo in the link.</p>
            <Button href="/" variant="soft">
                Go to the home page
            </Button>
        </main>
    );
}
