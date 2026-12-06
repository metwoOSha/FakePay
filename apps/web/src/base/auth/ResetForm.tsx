import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { ApiError } from '@/api/http';
import Button from '@/components/Button/Button';
import Notice from '@/components/Notice/Notice';
import PasswordField from '@/components/PasswordField/PasswordField';
import { useResetPassword } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { type ResetValues, resetSchema } from '@/schemas/auth.schema';
import cls from './Auth.module.css';
import AuthHeading from './AuthHeading';
import { authErrorText } from './authErrors';

export default function ResetForm() {
    useDocumentTitle('Set a new password');
    const token = useSearchParams()[0].get('token') ?? '';
    const { mutate, isPending, error } = useResetPassword();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ResetValues>({ resolver: zodResolver(resetSchema) });

    const badLink = !token || (error instanceof ApiError && error.status === 400);

    return (
        <div className={cls.page}>
            <AuthHeading title="Set a new password" lead="You stay logged in after saving. Every other device gets logged out." />
            {badLink ? (
                <Notice tone="danger">
                    This reset link is invalid or has expired. <Link to="/forgot-password">Ask for a new one</Link>
                </Notice>
            ) : (
                error && <Notice tone="danger">{authErrorText(error)}</Notice>
            )}
            <form className={cls.form} onSubmit={handleSubmit((values) => mutate({ ...values, token }))} noValidate>
                <PasswordField
                    label="New password"
                    autoComplete="new-password"
                    placeholder="Make up a password"
                    disabled={isPending || !token}
                    error={errors.password?.message}
                    hint="At least 8 characters."
                    {...register('password')}
                />
                <Button type="submit" size="lg" block loading={isPending} disabled={!token} className={cls.submit}>
                    {isPending ? 'Saving…' : 'Save and log in'}
                </Button>
            </form>
        </div>
    );
}
