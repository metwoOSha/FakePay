import { useSearchParams } from 'react-router';
import Button from '@/components/Button/Button';
import Icon from '@/components/Icon/Icon';
import { useForgotPassword } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import cls from './Auth.module.css';
import AuthHeading from './AuthHeading';

export default function ForgotSent() {
    useDocumentTitle('Check your email');
    const email = useSearchParams()[0].get('email') ?? '';
    // Sending again goes through the same request and lands on this page again
    const { mutate, isPending, isSuccess } = useForgotPassword();

    return (
        <div className={cls.page}>
            <AuthHeading
                title="Check your email"
                lead={
                    <>
                        If <strong>{email || 'this email'}</strong> has an account, a reset link is on its way.
                    </>
                }
            />
            <div className={cls.sent}>
                <span className={cls.sentIcon}>
                    <Icon name="mail" size={20} />
                </span>
                <span>
                    The link works for 30 minutes. Didn&apos;t get it? Check spam, or{' '}
                    {email ? (
                        <button type="button" className={cls.inlineButton} disabled={isPending} onClick={() => mutate({ email })}>
                            send it again
                        </button>
                    ) : (
                        'ask for a new one'
                    )}
                    .
                </span>
            </div>
            <output className="visually-hidden" aria-live="polite">
                {isSuccess ? 'Sent again.' : ''}
            </output>
            <Button href="/login" variant="soft" size="lg" block>
                Back to log in
            </Button>
        </div>
    );
}
