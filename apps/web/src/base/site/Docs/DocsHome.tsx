import { Link } from 'react-router';
import Icon, { type IconName } from '@/components/Icon/Icon';
import PageContainer from '@/components/PageContainer/PageContainer';
import { DOCS_BASE_URL, docsPath } from '@/config/docs';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useDocsSearch } from '@/store/docs.store';
import cls from './DocsHome.module.css';

const START: { title: string; text: string; cta: string; slug: string; icon: IconName }[] = [
    {
        title: 'Quickstart',
        text: 'Take a payment end to end in about ten minutes: project, keys, checkout, webhook.',
        cta: 'Start here',
        slug: 'quickstart',
        icon: 'pointer',
    },
    {
        title: 'Guides',
        text: 'Statuses, cancelling, refunds, retries, signatures and testing on localhost.',
        cta: 'Browse guides',
        slug: 'introduction',
        icon: 'list',
    },
    {
        title: 'API reference',
        text: 'Every endpoint with its parameters, errors and examples in eight languages.',
        cta: 'Open the reference',
        slug: 'api',
        icon: 'webhook',
    },
];

const STACKS = [
    { name: 'Next.js', mark: 'Nx', note: 'Server Actions and route handlers', slug: 'frameworks/nextjs' },
    { name: 'NestJS', mark: 'Ns', note: 'Controller and raw body', slug: 'frameworks/nestjs' },
    { name: 'Express', mark: 'Ex', note: 'express.raw on the webhook route', slug: 'frameworks/express' },
    { name: 'Laravel', mark: 'Lv', note: 'HTTP client and CSRF', slug: 'frameworks/laravel' },
    { name: 'FastAPI', mark: 'Fa', note: 'httpx and the raw body', slug: 'frameworks/fastapi' },
    { name: 'Spring Boot', mark: 'Sb', note: 'RestClient and RestController', slug: 'frameworks/spring-boot' },
];

const POPULAR = [
    { title: 'Verify webhook signatures', slug: 'webhooks/signatures' },
    { title: 'Payment statuses', slug: 'payments/statuses' },
    { title: 'Cancel and expire a payment', slug: 'payments/cancel' },
    { title: 'Test webhooks on localhost', slug: 'webhooks/localhost' },
    { title: 'Idempotent requests', slug: 'payments/idempotency' },
    { title: 'Errors', slug: 'api/errors' },
];

export default function DocsHome() {
    useDocumentTitle('FakePay docs');
    const openSearch = useDocsSearch((state) => state.setOpen);

    return (
        <PageContainer as="main" id="main" className={cls.page}>
            <section className={cls.hero}>
                <span className={cls.badge}>API v1 · Fake money only</span>
                <h1 className={cls.title}>Build a checkout without real money</h1>
                <p className={cls.lead}>
                    FakePay works like Stripe or WayForPay: your server creates a payment, the buyer pays on a hosted page, and a signed
                    webhook tells your server it&apos;s done. Any 16-digit card number pays.
                </p>
                <button type="button" className={cls.search} onClick={() => openSearch(true)}>
                    <Icon name="search" />
                    <span>Search guides and the API reference</span>
                    <kbd className={cls.searchKey}>Ctrl K</kbd>
                </button>
            </section>

            <section className={cls.start} aria-label="Where to start">
                {START.map((item) => (
                    <Link key={item.slug} to={docsPath(item.slug)} className={cls.card}>
                        <span className={cls.cardIcon}>
                            <Icon name={item.icon} size={20} />
                        </span>
                        <span className={cls.cardTitle}>{item.title}</span>
                        <span className={cls.cardText}>{item.text}</span>
                        <span className={cls.cardCta}>{item.cta}</span>
                    </Link>
                ))}
            </section>

            <section className={cls.split}>
                <div>
                    <h2 className={cls.h2}>Pick your stack</h2>
                    <p className={cls.text}>A full integration for each: create a payment, read the raw body, check the signature.</p>
                    <div className={cls.stacks}>
                        {STACKS.map((stack) => (
                            <Link key={stack.slug} to={docsPath(stack.slug)} className={cls.stack}>
                                <span className={cls.stackMark} aria-hidden="true">
                                    {stack.mark}
                                </span>
                                <span className={cls.stackText}>
                                    <span className={cls.stackName}>{stack.name}</span>
                                    <span className={cls.stackNote}>{stack.note}</span>
                                </span>
                            </Link>
                        ))}
                    </div>
                </div>
                <div>
                    <h2 className={cls.h2}>Popular</h2>
                    <ul className={cls.popular}>
                        {POPULAR.map((item) => (
                            <li key={item.slug}>
                                <Link to={docsPath(item.slug)}>{item.title}</Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <section className={cls.basics}>
                <div>
                    <h2 className={cls.h2}>The basics</h2>
                    <p className={cls.text}>
                        Requests go to <code>{DOCS_BASE_URL}</code> with your secret key: <code>Authorization: Bearer sk_test_…</code>.
                        Amounts are in minor units: <code>45000</code> is 450.00.
                    </p>
                    <p className={cls.text}>A payment goes:</p>
                    <div className={cls.flow}>
                        <span className={cls.pending}>pending</span>
                        <span aria-hidden="true">→</span>
                        <span className={cls.succeeded}>succeeded</span>
                        <span aria-hidden="true">→</span>
                        <span className={cls.neutral}>refunded</span>
                    </div>
                    <p className={cls.textMuted}>
                        or <span className={cls.pending}>pending</span> → <span className={cls.expired}>expired</span> when time runs out or
                        you close it. <Link to={docsPath('payments/statuses')}>Payment statuses</Link>
                    </p>
                </div>
                <div className={cls.terminal}>
                    <div className={cls.terminalHead}>Terminal</div>
                    <pre className={cls.terminalCode}>
                        <code>{`curl "${DOCS_BASE_URL}/v1/payments?limit=3" \\\n  -H "Authorization: Bearer $FAKEPAY_KEY"`}</code>
                    </pre>
                </div>
            </section>
        </PageContainer>
    );
}
