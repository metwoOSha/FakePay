import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { ApiError } from '@/api/http';
import Button from '@/components/Button/Button';
import Field from '@/components/Field/Field';
import Notice from '@/components/Notice/Notice';
import PasswordField from '@/components/PasswordField/PasswordField';
import { useSignup } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { type SignupValues, signupSchema } from '@/schemas/auth.schema';
import cls from './Auth.module.css';
import AuthHeading from './AuthHeading';
import { authErrorText } from './authErrors';

export default function SignupForm() {
    useDocumentTitle('Create an account');
    const { mutate, isPending, error } = useSignup();
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<SignupValues>({ resolver: zodResolver(signupSchema) });

    const taken = error instanceof ApiError && error.status === 409;

    return (
        <div className={cls.page}>
            <AuthHeading title="Create your account" lead="Free. Make projects, get keys, take fake payments." />
            {error && (
                <Notice tone="danger" id="auth-error">
                    {taken ? (
                        <>
                            This email already has an account. <Link to="/login">Log in instead</Link>
                        </>
                    ) : (
                        authErrorText(error)
                    )}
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
                    invalid={taken}
                    describedBy={taken ? 'auth-error' : undefined}
                    {...register('email')}
                />
                <PasswordField
                    label="Password"
                    autoComplete="new-password"
                    placeholder="Make up a password"
                    disabled={isPending}
                    error={errors.password?.message}
                    hint="At least 8 characters."
                    {...register('password')}
                />
                <Button type="submit" size="lg" block loading={isPending} className={cls.submit}>
                    {isPending ? 'Creating account…' : 'Create account'}
                </Button>
            </form>
            <p className={cls.switch}>
                Already have an account? <Link to="/login">Log in</Link>
            </p>
        </div>
    );
}
