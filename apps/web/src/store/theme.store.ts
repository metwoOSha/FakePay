import { create } from 'zustand';

export type Theme = 'dark' | 'light';

const KEY = 'fp-theme';

/** The theme index.html already put on <html> before the first paint */
function initialTheme(): Theme {
    return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

type ThemeState = {
    theme: Theme;
    toggle: () => void;
};

/** Dark by default; the choice is kept in localStorage for the next visit. */
export const useThemeStore = create<ThemeState>((set, get) => ({
    theme: initialTheme(),
    toggle: () => {
        const theme: Theme = get().theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = theme;
        try {
            localStorage.setItem(KEY, theme);
        } catch {
            // Private mode: the theme still switches, it just isn't remembered
        }
        set({ theme });
    },
}));
