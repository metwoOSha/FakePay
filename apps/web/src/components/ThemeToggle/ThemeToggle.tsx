import clsx from 'clsx';
import Icon from '@/components/Icon/Icon';
import { useThemeStore } from '@/store/theme.store';
import cls from './ThemeToggle.module.css';

/** round: an icon button. labelled: icon and text, for menus. */
export default function ThemeToggle({ variant = 'round', className }: { variant?: 'round' | 'soft' | 'labelled'; className?: string }) {
    const { theme, toggle } = useThemeStore();
    const next = theme === 'dark' ? 'light' : 'dark';
    const label = `Switch to ${next} theme`;

    if (variant === 'labelled') {
        return (
            <button type="button" onClick={toggle} className={clsx(cls.labelled, className)}>
                <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
                {next === 'light' ? 'Light theme' : 'Dark theme'}
            </button>
        );
    }

    return (
        <button type="button" onClick={toggle} aria-label={label} title={label} className={clsx(cls.round, cls[variant], className)}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
        </button>
    );
}
