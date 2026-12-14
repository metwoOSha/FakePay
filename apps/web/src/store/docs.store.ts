import { create } from 'zustand';

export type TabGroup = 'lang' | 'framework';

const KEY = 'fp-docs-tabs';

const DEFAULTS: Record<TabGroup, string> = { lang: 'node', framework: 'express' };

function saved(): Record<TabGroup, string> {
    try {
        return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Record<TabGroup, string>>) };
    } catch {
        return DEFAULTS;
    }
}

function remember(tabs: Record<TabGroup, string>) {
    try {
        localStorage.setItem(KEY, JSON.stringify(tabs));
    } catch {
        return;
    }
}

type DocsTabsState = {
    tabs: Record<TabGroup, string>;
    pick: (group: TabGroup, tab: string) => void;
};

export const useDocsTabs = create<DocsTabsState>((set, get) => ({
    tabs: saved(),
    pick: (group, tab) => {
        const tabs = { ...get().tabs, [group]: tab };
        remember(tabs);
        set({ tabs });
    },
}));

type DocsSearchState = { open: boolean; setOpen: (open: boolean) => void };

export const useDocsSearch = create<DocsSearchState>((set) => ({
    open: false,
    setOpen: (open) => set({ open }),
}));
