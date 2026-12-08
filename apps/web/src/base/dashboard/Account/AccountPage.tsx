import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import Button from '@/components/Button/Button';
import Field from '@/components/Field/Field';
import Icon from '@/components/Icon/Icon';
import Notice from '@/components/Notice/Notice';
import PasswordField from '@/components/PasswordField/PasswordField';
import { useChangeEmail, useChangePassword, useUpdateProfile } from '@/hooks/useAccount';
import { useMe } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
    type EmailValues,
    emailSchema,
    type PasswordValues,
    passwordSchema,
    type ProfileValues,
    profileSchema,
} from '@/schemas/auth.schema';
import type { User } from '@/types/user.types';
import cls from '../Dashboard.module.css';
import page from './Account.module.css';

function ProfileForm({ user }: { user: User }) {
    const save = useUpdateProfile();
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: { name: user.name ?? '' } });

    return (
        <section aria-labelledby="a-name" className={cls.section}>
            <div>
                <h2 id="a-name" className={cls.h2}>
                    Name
                </h2>
                <p className={cls.sub}>Shown in the menu instead of your email.</p>
            </div>
            {save.isSuccess && !isDirty && <output className={page.saved}>Saved.</output>}
            {save.error && <Notice tone="danger">{save.error.message}</Notice>}
            <form
                className={page.form}
                noValidate
                onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: (saved) => reset({ name: saved.name ?? '' }) }))}
            >
                <Field label="Your name" autoComplete="name" error={errors.name?.message} {...register('name')} />
                <Button type="submit" variant="primary" size="sm" loading={save.isPending} disabled={!isDirty}>
                    Save name
                </Button>
            </form>
        </section>
    );
}

function EmailForm({ user }: { user: User }) {
    const save = useChangeEmail();
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<EmailValues>({ resolver: zodResolver(emailSchema), defaultValues: { email: user.email, password: '' } });

    return (
        <section aria-labelledby="a-email" className={cls.section}>
            <div>
                <h2 id="a-email" className={cls.h2}>
                    Email
                </h2>
                <p className={cls.sub}>You log in with it, and password reset links go there.</p>
            </div>
            {save.isSuccess && <output className={page.saved}>Saved. Log in with {save.data.email} from now on.</output>}
            {save.error && <Notice tone="danger">{save.error.message}</Notice>}
            <form
                className={page.form}
                noValidate
                onSubmit={handleSubmit((values) =>
                    save.mutate(values, { onSuccess: (saved) => reset({ email: saved.email, password: '' }) })
                )}
            >
                <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
                <PasswordField
                    label="Current password"
                    autoComplete="current-password"
                    error={errors.password?.message}
                    {...register('password')}
                />
                <Button type="submit" variant="primary" size="sm" loading={save.isPending}>
                    Change email
                </Button>
            </form>
        </section>
    );
}

function PasswordForm() {
    const save = useChangePassword();
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: '', newPassword: '' } });

    return (
        <section aria-labelledby="a-password" className={cls.section}>
            <div>
                <h2 id="a-password" className={cls.h2}>
                    Password
                </h2>
                <p className={cls.sub}>A new password logs you out on every other device. This one stays logged in.</p>
            </div>
            {save.isSuccess && <output className={page.saved}>Password changed. Other devices are logged out.</output>}
            {save.error && <Notice tone="danger">{save.error.message}</Notice>}
            <form className={page.form} noValidate onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: () => reset() }))}>
                <PasswordField
                    label="Current password"
                    autoComplete="current-password"
                    error={errors.currentPassword?.message}
                    {...register('currentPassword')}
                />
                <PasswordField
                    label="New password"
                    autoComplete="new-password"
                    hint="At least 8 characters"
                    error={errors.newPassword?.message}
                    {...register('newPassword')}
                />
                <Button type="submit" variant="primary" size="sm" loading={save.isPending}>
                    Change password
                </Button>
            </form>
        </section>
    );
}

/** The person's own name, email and password */
export default function AccountPage() {
    useDocumentTitle('Account');
    // RequireAuth lets this page open only with a user
    const { data: user } = useMe();
    if (!user) return null;

    return (
        <main id="main" className={page.page}>
            <Link to="/projects" className={page.back}>
                <Icon name="back" size={16} />
                Projects
            </Link>
            <h1 className={cls.h1}>Account</h1>
            <ProfileForm user={user} />
            <EmailForm user={user} />
            <PasswordForm />
        </main>
    );
}
