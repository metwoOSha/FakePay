const KEY = 'fp-last-project';

/** The project the dashboard opens with next time */
export function rememberProject(id: string) {
    try {
        localStorage.setItem(KEY, id);
    } catch {
        // Private mode: the dashboard opens the first project instead
    }
}

export function lastProject(): string | null {
    try {
        return localStorage.getItem(KEY);
    } catch {
        return null;
    }
}
