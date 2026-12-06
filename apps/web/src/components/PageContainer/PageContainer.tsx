import clsx from 'clsx';
import type { ComponentPropsWithoutRef, ElementType } from 'react';
import cls from './PageContainer.module.css';

type Props<T extends ElementType> = { as?: T } & ComponentPropsWithoutRef<T>;

/** The one page width: header, footer, landing and docs all line up on it */
export default function PageContainer<T extends ElementType = 'div'>({ as, className, ...rest }: Props<T>) {
    const Tag: ElementType = as ?? 'div';
    return <Tag className={clsx(cls.container, className)} {...rest} />;
}
