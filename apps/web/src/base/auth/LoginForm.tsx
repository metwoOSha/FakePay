import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { ApiError } from '@/api/http';
import Button from '@/components/Button/Button';
import Field from '@/components/Field/Field';
import Notice from '@/components/Notice/Notice';
import PasswordField from '@/components/PasswordField/PasswordField';
import { useLogin } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { type LoginValues, loginSchema } from '@/schemas/auth.schema';
import cls from './Auth.module.css';
import AuthHeading from './AuthHeading';
import { authErrorText } from './authErrors';

export default function LoginForm() {
    useDocumentTitle('Log in');
    const { mutate, isPending, error } = useLogin();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

    const wrong = error instanceof ApiError && error.status === 401;
    const message = wrong ? 'Email or password is wrong. Check both and try again.' : authErrorText(error);

    return (
        <div className={cls.page}>
            <AuthHeading title="Log in to FakePay" lead="Your projects, payments and keys are inside." />
            {message && (
                <Notice tone="danger" id="auth-error">
                    {message}
                </Notice>
            )}
            <form className={cls.form} onSubmit={handleSubmit((values) => mutate(values))} noValidate>
                <Field
                    label="Email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    disabled={isPending}
                    error={errors.email?.message}
                    invalid={wrong}
                    describedBy={wrong ? 'auth-error' : undefined}
                    {...register('email')}
                />
                <PasswordField
                    label="Password"
                    autoComplete="current-password"
                    placeholder="Your password"
                    disabled={isPending}
                    error={errors.password?.message}
                    invalid={wrong}
                    describedBy={wrong ? 'auth-error' : undefined}
                    {...register('password')}
                />
                <Link to="/forgot-password" className={cls.forgot}>
                    Forgot password?
                </Link>
                <Button type="submit" size="lg" block loading={isPending} className={cls.submit}>
                    {isPending ? 'Logging in…' : 'Log in'}
                </Button>
            </form>
            <p className={cls.switch}>
                New to FakePay? <Link to="/signup">Create an account</Link>
            </p>
        </div>
    );
}
