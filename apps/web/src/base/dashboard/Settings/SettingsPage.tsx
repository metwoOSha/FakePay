import { zodResolver } from '@hookform/resolvers/zod';
import clsx from 'clsx';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import Button from '@/components/Button/Button';
import CopyButton from '@/components/CopyButton/CopyButton';
import Dialog from '@/components/Dialog/Dialog';
import Notice from '@/components/Notice/Notice';
import Skeleton from '@/components/Skeleton/Skeleton';
import { useCurrentProject } from '@/hooks/useCurrentProject';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useProject, useRotateKey, useSetWebhookUrl } from '@/hooks/useProjects';
import { type WebhookUrlValues, webhookUrlSchema } from '@/schemas/project.schema';
import { formatDate } from '@/utils/format';
import cls from '../Dashboard.module.css';
import page from './Settings.module.css';

function WebhookUrlForm({ projectId, current }: { projectId: string; current: string | null }) {
    const save = useSetWebhookUrl(projectId);
    const {
        register,
        handleSubmit,
        formState: { errors, isDirty },
        reset,
    } = useForm<WebhookUrlValues>({ resolver: zodResolver(webhookUrlSchema), defaultValues: { webhookUrl: current ?? '' } });

    return (
        <section aria-labelledby="s-wh" className={cls.section}>
            <div>
                <h2 id="s-wh" className={cls.h2}>
                    Webhook URL
                </h2>
                <p className={cls.sub}>Where FakePay sends payment events. Leave it empty to stop sending.</p>
            </div>
            {save.isSuccess && !isDirty && (
                <output className={page.saved}>
                    {save.data.webhookUrl ? 'Saved. New events go to this address.' : 'Saved. Webhooks are off.'}
                </output>
            )}
            {save.error && <Notice tone="danger">{save.error.message}</Notice>}
            <form
                className={page.row}
                noValidate
                onSubmit={handleSubmit((values) =>
                    save.mutate(values, { onSuccess: (project) => reset({ webhookUrl: project.webhookUrl ?? '' }) })
                )}
            >
                <div className={page.grow}>
                    <label htmlFor="s-url" className={page.label}>
                        Webhook URL
                    </label>
                    <input
                        id="s-url"
                        type="url"
                        className={clsx(page.input, errors.webhookUrl && page.bad)}
                        placeholder="https://your-app.dev/webhooks/fakepay"
                        aria-invalid={Boolean(errors.webhookUrl) || undefined}
                        aria-describedby={errors.webhookUrl ? 's-url-error' : undefined}
                        {...register('webhookUrl')}
                    />
                    {errors.webhookUrl && (
                        <span id="s-url-error" className={page.error}>
                            {errors.webhookUrl.message}
                        </span>
                    )}
                </div>
                <Button type="submit" variant="primary" size="sm" loading={save.isPending}>
                    Save
                </Button>
            </form>
        </section>
    );
}

export default function SettingsPage() {
    const current = useCurrentProject();
    useDocumentTitle(`Settings · ${current.name}`);
    const { data: project, isPending, error } = useProject(current.id);
    const rotate = useRotateKey(current.id);
    const [secretShown, setSecretShown] = useState(false);
    const [confirming, setConfirming] = useState(false);

    if (isPending) {
        return (
            <div className={page.page}>
                <h1 className={cls.h1}>Settings</h1>
                <Skeleton height={140} />
                <Skeleton height={140} />
            </div>
        );
    }

    if (error) {
        return (
            <div className={page.page}>
                <h1 className={cls.h1}>Settings</h1>
                <Notice tone="danger">Couldn&apos;t load the settings. {error.message}</Notice>
            </div>
        );
    }

    return (
        <div className={page.page}>
            <h1 className={cls.h1}>Settings</h1>

            <WebhookUrlForm projectId={project.id} current={project.webhookUrl} />

            <section aria-labelledby="s-sec" className={cls.section}>
                <div>
                    <h2 id="s-sec" className={cls.h2}>
                        Webhook signing secret
                    </h2>
                    <p className={cls.sub}>Your server checks the FakePay-Signature header with it, so nobody can fake a webhook.</p>
                </div>
                <div className={page.row}>
                    <code className={clsx(page.value, page.grow)}>{secretShown ? project.webhookSecret : `whsec_${'•'.repeat(24)}`}</code>
                    <Button variant="outline" size="sm" aria-pressed={secretShown} onClick={() => setSecretShown((value) => !value)}>
                        {secretShown ? 'Hide' : 'Show'}
                    </Button>
                    <CopyButton text={project.webhookSecret} label="Copy webhook signing secret" />
                </div>
            </section>

            <section aria-labelledby="s-key" className={cls.section}>
                <div>
                    <h2 id="s-key" className={cls.h2}>
                        Secret API key
                    </h2>
                    <p className={cls.sub}>
                        Your server sends it with every API request. FakePay keeps only its first characters, so the full key can&apos;t be
                        shown again.
                    </p>
                </div>

                {rotate.data ? (
                    <>
                        <Notice tone="warning">
                            This is the new key. Copy it now: it won&apos;t be shown again. The old key no longer works.
                        </Notice>
                        <div className={page.row}>
                            <code className={clsx(page.value, page.grow)}>{rotate.data.secretKey}</code>
                            <CopyButton text={rotate.data.secretKey} label="Copy the new API key" />
                        </div>
                    </>
                ) : (
                    <div className={clsx(page.row, page.spread)}>
                        <code className={page.value}>{project.apiKeyPrefix}</code>
                        <Button variant="danger" size="sm" onClick={() => setConfirming(true)}>
                            Make a new key
                        </Button>
                    </div>
                )}
                <p className={page.hint}>A new key stops the old one at once. Put it in your server&apos;s .env right after.</p>
            </section>

            <section aria-labelledby="s-project" className={cls.section}>
                <h2 id="s-project" className={cls.h2}>
                    Project
                </h2>
                <dl className={clsx(cls.details, page.small)}>
                    <div>
                        <dt>Name</dt>
                        <dd>{project.name}</dd>
                    </div>
                    <div>
                        <dt>Project ID</dt>
                        <dd className={cls.num}>{project.id}</dd>
                    </div>
                    <div>
                        <dt>Created</dt>
                        <dd>{formatDate(project.createdAt)}</dd>
                    </div>
                </dl>
            </section>

            <Dialog
                open={confirming}
                onClose={() => setConfirming(false)}
                title="Make a new key?"
                description="The old key stops working right away. You'll see the new key once, then put it in your server's .env."
            >
                {rotate.error && <Notice tone="danger">{rotate.error.message}</Notice>}
                <div className={page.actions}>
                    <Button
                        variant="dangerSolid"
                        size="sm"
                        loading={rotate.isPending}
                        onClick={() => rotate.mutate(undefined, { onSuccess: () => setConfirming(false) })}
                    >
                        Make new key
                    </Button>
                    {/* The safe choice gets the focus, so Enter never breaks the old key by accident */}
                    {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
                    <Button variant="outline" size="sm" autoFocus onClick={() => setConfirming(false)}>
                        Keep current key
                    </Button>
                </div>
            </Dialog>
        </div>
    );
}
