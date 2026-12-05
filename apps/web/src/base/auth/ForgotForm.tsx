import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import Button from '@/components/Button/Button';
import Field from '@/components/Field/Field';
import Notice from '@/components/Notice/Notice';
import { useForgotPassword } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { type ForgotValues, forgotSchema } from '@/schemas/auth.schema';
import cls from './Auth.module.css';
import AuthHeading from './AuthHeading';
import { authErrorText } from './authErrors';

export default function ForgotForm() {
    useDocumentTitle('Reset your password');
    const { mutate, isPending, error } = useForgotPassword();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema) });

    return (
        <div className={cls.page}>
            <AuthHeading title="Reset your password" lead="Enter your account's email. We'll send a link to set a new password." />
            {error && <Notice tone="danger">{authErrorText(error)}</Notice>}
            <form className={cls.form} onSubmit={handleSubmit((values) => mutate(values))} noValidate>
                <Field
                    label="Email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    disabled={isPending}
                    error={errors.email?.message}
                    {...register('email')}
                />
                <Button type="submit" size="lg" block loading={isPending} className={cls.submit}>
                    {isPending ? 'Sending…' : 'Send reset link'}
                </Button>
            </form>
            <p className={cls.switch}>
                Remembered it? <Link to="/login">Log in</Link>
            </p>
        </div>
    );
}
