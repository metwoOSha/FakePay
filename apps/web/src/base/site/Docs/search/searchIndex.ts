import GithubSlugger from 'github-slugger';
import { type DocsSection, findLink, sectionOf } from '@/config/docs';

export type SearchEntry = {
    slug: string;
    section: DocsSection;
    page: string;
    group: string;
    heading: string | null;
    anchor: string | null;
    text: string;
};

export type SearchHit = SearchEntry & { score: number; snippet: string };

const RAW = import.meta.glob<string>('/src/content/docs/**/*.mdx', { query: '?raw', import: 'default' });

function slugOf(path: string) {
    return path.replace('/src/content/docs/', '').replace(/(\/index)?\.mdx$/, '');
}

function plain(markdown: string) {
    return markdown
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/<\/?[A-Z][^>]*>/g, ' ')
        .replace(/^\|?[\s|:-]+\|?$/gm, ' ')
        .replace(/^\s*(?:[-*]|\d+\.)\s+/gm, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[`*_>|]/g, ' ')
        .replace(/^-{3,}$/gm, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function entriesOf(path: string, raw: string): SearchEntry[] {
    const slug = slugOf(path);
    const place = findLink(slug);
    const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(raw);
    const title =
        /^title:\s*(.+)$/m
            .exec(frontmatter?.[1] ?? '')?.[1]
            .replace(/^['"]|['"]$/g, '')
            .replace(/\\"/g, '"') ??
        place?.link.title ??
        slug;
    const description =
        /^description:\s*(.+)$/m
            .exec(frontmatter?.[1] ?? '')?.[1]
            .replace(/^['"]|['"]$/g, '')
            .replace(/\\"/g, '"') ?? '';
    const body = raw.slice(frontmatter?.[0].length ?? 0);
    const slugger = new GithubSlugger();
    const base = { slug, section: sectionOf(slug), page: title, group: place?.group.title ?? '' };

    const entries: SearchEntry[] = [];
    let heading: string | null = null;
    let anchor: string | null = null;
    let lines: string[] = [description];

    const flush = () => entries.push({ ...base, heading, anchor, text: plain(lines.join('\n')) });

    let inFence = false;
    for (const line of body.split('\n')) {
        if (line.startsWith('```')) inFence = !inFence;
        const match = !inFence && /^(#{2,3})\s+(.+)$/.exec(line);
        if (match) {
            flush();
            heading = plain(match[2]);
            anchor = slugger.slug(heading);
            lines = [];
        } else {
            lines.push(line);
        }
    }
    flush();
    return entries;
}

let index: Promise<SearchEntry[]> | null = null;

export function loadIndex() {
    index ??= Promise.all(Object.entries(RAW).map(async ([path, load]) => entriesOf(path, await load()))).then((all) => all.flat());
    return index;
}

function snippetOf(text: string, word: string) {
    const at = text.toLowerCase().indexOf(word);
    if (at === -1) return text.slice(0, 110);
    const start = Math.max(0, at - 40);
    return `${start > 0 ? '…' : ''}${text.slice(start, start + 120)}${start + 120 < text.length ? '…' : ''}`;
}

export function search(entries: SearchEntry[], query: string): SearchHit[] {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];

    const hits: SearchHit[] = [];
    for (const entry of entries) {
        const page = entry.page.toLowerCase();
        const heading = entry.heading?.toLowerCase() ?? '';
        const text = entry.text.toLowerCase();
        let score = 0;
        let all = true;
        for (const word of words) {
            if (page.includes(word)) score += entry.heading ? 4 : 10;
            else if (heading.includes(word)) score += 7;
            else if (text.includes(word)) score += 1;
            else all = false;
        }
        if (!all) continue;
        if (page.startsWith(words[0]) && !entry.heading) score += 5;
        hits.push({ ...entry, score, snippet: snippetOf(entry.text, words[0]) });
    }

    return hits.sort((a, b) => b.score - a.score).slice(0, 12);
}
