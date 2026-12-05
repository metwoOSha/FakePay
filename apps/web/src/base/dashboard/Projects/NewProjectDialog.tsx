import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import Button from '@/components/Button/Button';
import Dialog from '@/components/Dialog/Dialog';
import Field from '@/components/Field/Field';
import Notice from '@/components/Notice/Notice';
import { useCreateProject } from '@/hooks/useProjects';
import { type NewProjectValues, newProjectSchema } from '@/schemas/project.schema';
import type { ProjectWithKey } from '@/types/project.types';
import cls from './Projects.module.css';

type Props = { open: boolean; onClose: () => void; onCreated: (project: ProjectWithKey) => void };

export default function NewProjectDialog({ open, onClose, onCreated }: Props) {
    const { mutate, isPending, error, reset: resetRequest } = useCreateProject();
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<NewProjectValues>({ resolver: zodResolver(newProjectSchema), defaultValues: { name: '', webhookUrl: '' } });

    function close() {
        reset();
        resetRequest();
        onClose();
    }

    return (
        <Dialog
            open={open}
            onClose={close}
            position="top"
            title="New project"
            description="Name it after your app. Buyers see this name on the checkout page."
        >
            <form
                className={cls.dialogForm}
                noValidate
                onSubmit={handleSubmit((values) =>
                    mutate(values, {
                        onSuccess: (project) => {
                            reset();
                            onCreated(project);
                        },
                    })
                )}
            >
                <Field
                    label="Project name"
                    autoComplete="off"
                    placeholder="Ticketember"
                    error={errors.name?.message}
                    {...register('name')}
                />
                <Field
                    label="Webhook URL, optional"
                    type="url"
                    autoComplete="off"
                    placeholder="https://your-app.dev/webhooks/fakepay"
                    error={errors.webhookUrl?.message}
                    hint="You can add it later in Settings."
                    {...register('webhookUrl')}
                />
                {error && <Notice tone="danger">{error.message}</Notice>}
                <div className={cls.dialogActions}>
                    <Button type="submit" loading={isPending}>
                        {isPending ? 'Creating…' : 'Create project'}
                    </Button>
                    <Button variant="soft" onClick={close}>
                        Cancel
                    </Button>
                </div>
            </form>
        </Dialog>
    );
}
