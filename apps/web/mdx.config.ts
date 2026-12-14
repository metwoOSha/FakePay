import mdx, { type Options } from '@mdx-js/rollup';
import rehypeShiki from '@shikijs/rehype';
import rehypeSlug from 'rehype-slug';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import type { ShikiTransformer, ThemeRegistrationRaw } from 'shiki';
import type { Plugin } from 'vite';

const codeTheme: ThemeRegistrationRaw = {
    name: 'fakepay',
    type: 'dark',
    colors: { 'editor.background': '#0e0e11', 'editor.foreground': '#e4e7f0' },
    settings: [
        { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#8e95ab', fontStyle: 'italic' } },
        { scope: ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.operator.new'], settings: { foreground: '#b9adff' } },
        { scope: ['string', 'string.template', 'punctuation.definition.string'], settings: { foreground: '#9fe3b8' } },
        { scope: ['constant.numeric', 'constant.language', 'constant.character'], settings: { foreground: '#ffc98a' } },
        { scope: ['entity.name.function', 'support.function', 'meta.function-call'], settings: { foreground: '#8fd1ff' } },
        { scope: ['entity.name.type', 'entity.name.class', 'support.class', 'support.type'], settings: { foreground: '#ffd9a0' } },
        { scope: ['support.type.property-name', 'meta.object-literal.key', 'entity.name.tag'], settings: { foreground: '#cfc6ff' } },
        { scope: ['variable.parameter', 'variable.other.readwrite'], settings: { foreground: '#e4e7f0' } },
        { scope: ['punctuation', 'meta.brace'], settings: { foreground: '#aab0c4' } },
    ],
};

const META_ATTRIBUTES = ['tab', 'title', 'file', 'status'] as const;

function parseMeta(meta: string): Record<string, string> {
    const result: Record<string, string> = {};
    for (const match of meta.matchAll(/(\w+)="([^"]*)"/g)) result[match[1]] = match[2];
    return result;
}

const metaToAttributes: ShikiTransformer = {
    pre(node) {
        const meta = (this.options.meta ?? {}) as Record<string, unknown>;
        for (const key of META_ATTRIBUTES) {
            if (typeof meta[key] === 'string') node.properties[`data-${key}`] = meta[key];
        }
        node.properties['data-language'] = this.options.lang;
        delete node.properties.style;
        delete node.properties.tabindex;
    },
};

const mdxOptions: Options = {
    remarkPlugins: [remarkGfm, remarkFrontmatter, [remarkMdxFrontmatter, { name: 'frontmatter' }]],
    rehypePlugins: [
        rehypeSlug,
        [
            rehypeShiki,
            {
                theme: codeTheme,
                langs: [
                    'bash',
                    'javascript',
                    'typescript',
                    'tsx',
                    'python',
                    'php',
                    'go',
                    'java',
                    'csharp',
                    'ruby',
                    'json',
                    'http',
                    'ini',
                    'text',
                ],
                parseMetaString: parseMeta,
                transformers: [metaToAttributes],
            },
        ],
    ],
};

export function docsMdx(): Plugin {
    const plugin = mdx(mdxOptions) as Plugin;
    const transform = plugin.transform as (this: unknown, code: string, id: string) => unknown;
    return {
        ...plugin,
        enforce: 'pre',
        transform(code, id) {
            return id.includes('?') ? null : transform.call(this, code, id);
        },
    } as Plugin;
}
