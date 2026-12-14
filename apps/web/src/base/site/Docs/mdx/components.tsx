import type { MDXComponents } from 'mdx/types';
import type { ComponentPropsWithoutRef } from 'react';
import { Link } from 'react-router';
import { Callout, Card, Cards, Column, Columns, Endpoint, Param, Step } from './Blocks';
import { CodeBlock, CodeTabs } from './Code';
import cls from './Prose.module.css';

function heading(Tag: 'h2' | 'h3') {
    return function Heading({ id, children, ...rest }: ComponentPropsWithoutRef<'h2'>) {
        return (
            <Tag id={id} {...rest}>
                {children}
                {id && (
                    <a href={`#${id}`} className={cls.anchor} aria-label="Link to this section">
                        #
                    </a>
                )}
            </Tag>
        );
    };
}

function Anchor({ href = '', children, ...rest }: ComponentPropsWithoutRef<'a'>) {
    if (href.startsWith('/')) {
        return (
            <Link to={href} {...rest}>
                {children}
            </Link>
        );
    }
    if (href.startsWith('#'))
        return (
            <a href={href} {...rest}>
                {children}
            </a>
        );
    return (
        <a href={href} target="_blank" rel="noreferrer" {...rest}>
            {children}
        </a>
    );
}

function Table(props: ComponentPropsWithoutRef<'table'>) {
    return (
        <div className={cls.tableWrap}>
            <table {...props} />
        </div>
    );
}

export const mdxComponents: MDXComponents = {
    h2: heading('h2'),
    h3: heading('h3'),
    a: Anchor,
    table: Table,
    pre: CodeBlock,
    CodeTabs,
    Callout,
    Step,
    Endpoint,
    Param,
    Columns,
    Column,
    Cards,
    Card,
};
