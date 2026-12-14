import type { MDXContent } from 'mdx/types';

export type DocFrontmatter = { title: string; description?: string };

export type DocModule = { default: MDXContent; frontmatter: DocFrontmatter };

const MODULES = import.meta.glob<DocModule>('/src/content/docs/**/*.mdx');

export function loadDoc(slug: string): Promise<DocModule> | null {
    const load = MODULES[`/src/content/docs/${slug}.mdx`] ?? MODULES[`/src/content/docs/${slug}/index.mdx`];
    return load ? load() : null;
}

export const sourcePath = (slug: string) => (MODULES[`/src/content/docs/${slug}.mdx`] ? `${slug}.mdx` : `${slug}/index.mdx`);
