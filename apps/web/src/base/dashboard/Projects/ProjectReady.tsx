import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import Button from '@/components/Button/Button';
import CodeBlock, { Key, Line, Str } from '@/components/CodeBlock/CodeBlock';
import CopyButton from '@/components/CopyButton/CopyButton';
import Icon from '@/components/Icon/Icon';
import Notice from '@/components/Notice/Notice';
import { LINKS } from '@/config/links';
import type { ProjectWithKey } from '@/types/project.types';
import cls from './Projects.module.css';

/** Right after creating a project: the only time its secret key is shown. */
export default function ProjectReady({ project }: { project: ProjectWithKey }) {
    const heading = useRef<HTMLHeadingElement>(null);
    const url = window.location.origin;
    const env = `FAKEPAY_URL=${url}\nFAKEPAY_KEY=${project.secretKey}\nFAKEPAY_WEBHOOK_SECRET=${project.webhookSecret}`;

    // The dialog closed and the page changed: move focus to the news
    useEffect(() => heading.current?.focus(), []);

    const secrets = [
        { label: 'API key', value: project.secretKey, hint: 'Your server sends it with every request. Shown once.' },
        {
            label: 'Webhook signing secret',
            value: project.webhookSecret,
            hint: 'Your server checks webhook signatures with it. Also in Settings.',
        },
    ];

    return (
        <main id="main" className={cls.readyPage}>
            <div className={cls.ready}>
                <div className={cls.readyHead}>
                    <span className={cls.okIcon}>
                        <Icon name="check" size={26} strokeWidth={2.5} />
                    </span>
                    <h1 ref={heading} tabIndex={-1} className={cls.h1}>
                        {project.name} is ready
                    </h1>
                    <p className={cls.muted}>Put these two secrets into your app&apos;s .env. Then create a payment from your server.</p>
                </div>

                <Notice tone="warning">
                    Copy the API key now. FakePay keeps only its first characters, so it won&apos;t be shown again. Lost it? Make a new one
                    in Settings.
                </Notice>

                <div className={cls.secrets}>
                    {secrets.map((secret) => (
                        <div key={secret.label} className={cls.secret}>
                            <div className={cls.secretText}>
                                <span className={cls.strong}>{secret.label}</span>
                                <code className={cls.secretValue}>{secret.value}</code>
                                <span className={cls.hint}>{secret.hint}</span>
                            </div>
                            <CopyButton text={secret.value} label={`Copy ${secret.label.toLowerCase()}`} />
                        </div>
                    ))}
                </div>

                <CodeBlock title=".env of your app" copyText={env} copyLabel="Copy all three lines">
                    <Line>
                        <Key>FAKEPAY_URL</Key>=<Str>{url}</Str>
                    </Line>
                    <Line>
                        <Key>FAKEPAY_KEY</Key>=<Str>{project.secretKey}</Str>
                    </Line>
                    <Line>
                        <Key>FAKEPAY_WEBHOOK_SECRET</Key>=<Str>{project.webhookSecret}</Str>
                    </Line>
                </CodeBlock>

                <div className={cls.readyActions}>
                    <Button href={`/projects/${project.id}/payments`}>I&apos;ve saved them, open the dashboard</Button>
                    <Link to={LINKS.docs} className={cls.textLink}>
                        Read the quickstart
                    </Link>
                </div>
            </div>
        </main>
    );
}
