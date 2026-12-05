import Button from '@/components/Button/Button';
import Icon from '@/components/Icon/Icon';
import { useCopy } from './useCopy';

/** "Copy" that turns into "Copied"; a polite live region tells screen readers it worked. */
export default function CopyButton({
    text,
    label = 'Copy',
    variant = 'soft',
}: {
    text: string;
    label?: string;
    variant?: 'soft' | 'outline';
}) {
    const { copied, copy } = useCopy();

    return (
        <>
            <Button variant={variant} size="sm" onClick={() => void copy('value', text)}>
                <Icon name="copy" size={16} />
                {copied ? 'Copied' : label}
            </Button>
            <output className="visually-hidden" aria-live="polite">
                {copied ? 'Copied to clipboard.' : ''}
            </output>
        </>
    );
}
