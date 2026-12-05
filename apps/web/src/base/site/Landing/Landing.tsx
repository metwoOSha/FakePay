import clsx from 'clsx';
import { useState } from 'react';
import Button from '@/components/Button/Button';
import CodeBlock, { Comment, Key, Line, Str } from '@/components/CodeBlock/CodeBlock';
import Icon, { type IconName } from '@/components/Icon/Icon';
import PageContainer from '@/components/PageContainer/PageContainer';
import { LINKS } from '@/config/links';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import DemoCard from './DemoCard';
import cls from './Landing.module.css';

const FLOW: { icon: IconName; title: string; text: string; code: string; brand?: boolean }[] = [
    { icon: 'monitor', title: 'Your app', text: 'Creates a payment and sends the buyer to the checkout link.', code: 'POST /v1/payments' },
    {
        icon: 'card',
        title: 'FakePay checkout',
        text: 'The buyer types any card and pays. Nothing is charged.',
        code: 'status: "succeeded"',
        brand: true,
    },
    {
        icon: 'webhook',
        title: 'Your webhook',
        text: 'Gets a signed event, checks it and marks the order paid.',
        code: 'payment.succeeded → 200',
    },
];

const FEATURES: { icon: IconName; title: string; text: string }[] = [
    { icon: 'card', title: 'Checkout page', text: 'Light and dark, works on phones. The buyer types any card and pays.' },
    { icon: 'webhook', title: 'Signed webhooks', text: 'Every change comes with a signature. Failed deliveries retry with backoff.' },
    { icon: 'clock', title: 'Expiry', text: 'Unpaid payments expire at the time you set, and you get a webhook.' },
    { icon: 'returnArrow', title: 'Refunds', text: 'Refund a paid payment from the dashboard or the API.' },
    { icon: 'folder', title: 'Projects', text: 'One account, many projects. Each has its own key and webhook URL.' },
    { icon: 'list', title: 'Dashboard', text: 'Payments, webhook log, resend and test webhooks, keys.' },
];

const STEPS = [
    { title: 'Create a project', text: 'Sign up and name it after your app.' },
    { title: 'Copy two secrets', text: 'The API key and the webhook signing secret go into your .env.' },
    { title: 'Paste the code', text: 'The two snippets here: one creates a payment, one takes the webhook.' },
    { title: 'Make a test payment', text: 'Pay in your app with any card, then find the payment and its webhook in the dashboard.' },
];

const FAQ = [
    {
        q: 'Is any money charged?',
        a: 'No. FakePay never talks to a bank. Whatever card number you type, nothing is charged and nothing is stored but the last 4 digits.',
    },
    {
        q: 'Why not use Stripe test mode?',
        a: 'Test mode needs an account that can go live, and that isn’t open in every country. FakePay needs only an email, and works the same way.',
    },
    {
        q: 'Can a payment fail?',
        a: 'No. A payment is paid, expires when its time runs out, or gets refunded. That keeps the demo predictable.',
    },
    {
        q: 'Can I use it in production?',
        a: 'No. Use it for pet projects, demos and tests. When the project goes live, switch to a real provider.',
    },
];

function CreateSnippet() {
    return (
        <>
            <Line>
                <Comment>{'// When the buyer clicks "Pay"'}</Comment>
            </Line>
            <Line>
                <Key>const</Key> res = <Key>await</Key> fetch(<Str>{'`${FAKEPAY_URL}/v1/payments`'}</Str>, {'{'}
            </Line>
            <Line indent={2}>
                method: <Str>&apos;POST&apos;</Str>,
            </Line>
            <Line indent={2}>headers: {'{'}</Line>
            <Line indent={4}>
                Authorization: <Str>{'`Bearer ${process.env.FAKEPAY_KEY}`'}</Str>,
            </Line>
            <Line indent={4}>
                <Str>&apos;Content-Type&apos;</Str>: <Str>&apos;application/json&apos;</Str>,
            </Line>
            <Line indent={2}>{'},'}</Line>
            <Line indent={2}>body: JSON.stringify({'{'}</Line>
            <Line indent={4}>
                amount: <Str>45000</Str>, currency: <Str>&apos;UAH&apos;</Str>,
            </Line>
            <Line indent={4}>orderReference: order.code,</Line>
            <Line indent={4}>expiresAt: order.holdUntil,</Line>
            <Line indent={4}>
                successUrl: <Str>{'`${APP_URL}/orders/${order.id}`'}</Str>,
            </Line>
            <Line indent={4}>
                cancelUrl: <Str>{'`${APP_URL}/checkout/${order.id}`'}</Str>,
            </Line>
            <Line indent={2}>{'}),'}</Line>
            <Line>{'});'}</Line>
            <Line>
                <Key>const</Key> {'{ checkoutUrl }'} = <Key>await</Key> res.json();
            </Line>
            <Line>
                <Key>return</Key> redirect(checkoutUrl);
            </Line>
        </>
    );
}

function HookSnippet() {
    return (
        <>
            <Line>
                <Comment>{'// FakePay calls this when a payment changes'}</Comment>
            </Line>
            <Line>
                app.post(<Str>&apos;/webhooks/fakepay&apos;</Str>, (req, res) =&gt; {'{'}
            </Line>
            <Line indent={2}>
                <Key>const</Key> ok = verifySignature(
            </Line>
            <Line indent={4}>process.env.FAKEPAY_WEBHOOK_SECRET,</Line>
            <Line indent={4}>req.rawBody,</Line>
            <Line indent={4}>
                req.headers[<Str>&apos;fakepay-signature&apos;</Str>],
            </Line>
            <Line indent={2}>);</Line>
            <Line indent={2}>
                <Key>if</Key> (!ok) <Key>return</Key> res.sendStatus(<Str>400</Str>);
            </Line>
            <Line />
            <Line indent={2}>
                <Key>const</Key> {'{ type, data }'} = req.body;
            </Line>
            <Line indent={2}>
                <Key>if</Key> (type === <Str>&apos;payment.succeeded&apos;</Str>) markPaid(data.payment.orderReference);
            </Line>
            <Line indent={2}>
                <Key>if</Key> (type === <Str>&apos;payment.expired&apos;</Str>) releaseSeats(data.payment.orderReference);
            </Line>
            <Line />
            <Line indent={2}>
                res.sendStatus(<Str>200</Str>);
            </Line>
            <Line>{'});'}</Line>
        </>
    );
}

const TABS = [
    { key: 'create', label: 'Create a payment', Snippet: CreateSnippet },
    { key: 'hook', label: 'Handle the webhook', Snippet: HookSnippet },
] as const;

export default function Landing() {
    useDocumentTitle('FakePay: real payment flow, fake money');
    const [tab, setTab] = useState<(typeof TABS)[number]['key']>('create');
    const current = TABS.find((item) => item.key === tab)!;

    return (
        <main id="main">
            <PageContainer as="section" aria-labelledby="hero-title" className={cls.hero}>
                <div className={cls.heroText}>
                    <h1 id="hero-title" className={cls.h1}>
                        Real payment flow.
                        <br />
                        Fake money.
                    </h1>
                    <p className={cls.lead}>
                        A payment provider for pet projects and demos. It works like a real one, only the money is pretend. Any card number
                        goes through.
                    </p>
                    <div className={cls.ctas}>
                        <Button href={LINKS.signup}>Create a project</Button>
                        <Button href={LINKS.docs} variant="outline">
                            Read the docs
                        </Button>
                    </div>
                    <p className={cls.note}>
                        <Icon name="info" size={16} />
                        Free, and no money ever moves. Still, never type in a real card.
                    </p>
                </div>
                <DemoCard />
            </PageContainer>

            <section aria-labelledby="flow-title" className={cls.band}>
                <PageContainer className={cls.pad}>
                    <div className={cls.sectionHead}>
                        <h2 id="flow-title" className={cls.h2}>
                            How a payment travels
                        </h2>
                        <p className={cls.muted}>Three stops. Your app on both ends, FakePay in the middle.</p>
                    </div>
                    <ol className={cls.flow}>
                        <li aria-hidden="true" className={cls.track}>
                            <span className={cls.dot} />
                        </li>
                        {FLOW.map((stop) => (
                            <li key={stop.title} className={cls.stop}>
                                <span className={clsx(cls.stopIcon, stop.brand && cls.stopBrand)}>
                                    <Icon name={stop.icon} size={24} />
                                </span>
                                <span className={cls.stopTitle}>{stop.title}</span>
                                <span className={cls.muted}>{stop.text}</span>
                                <span className={cls.stopCode}>{stop.code}</span>
                            </li>
                        ))}
                    </ol>
                </PageContainer>
            </section>

            <section aria-labelledby="inside-title" className={cls.surfaceBand}>
                <PageContainer className={clsx(cls.pad, cls.side)}>
                    <div className={cls.sideHead}>
                        <h2 id="inside-title" className={cls.h2}>
                            What a real provider has, minus the money
                        </h2>
                        <p className={cls.muted}>
                            Your project talks to FakePay the same way it would talk to Stripe or LiqPay. Swap it for a real one later, the
                            flow stays.
                        </p>
                    </div>
                    <ul className={cls.features}>
                        {FEATURES.map((feature) => (
                            <li key={feature.title} className={cls.feature}>
                                <span className={cls.featureIcon}>
                                    <Icon name={feature.icon} size={20} />
                                </span>
                                <div className={cls.featureText}>
                                    <span className={cls.strong}>{feature.title}</span>
                                    <span className={cls.muted}>{feature.text}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </PageContainer>
            </section>

            <PageContainer as="section" aria-labelledby="connect-title" className={clsx(cls.pad, cls.connect)}>
                <div className={cls.connectText}>
                    <h2 id="connect-title" className={cls.h2}>
                        Connect any project in an evening
                    </h2>
                    <ol className={cls.steps}>
                        {STEPS.map((step, index) => (
                            <li key={step.title} className={cls.step}>
                                <span className={cls.stepNumber} aria-hidden="true">
                                    {index + 1}
                                </span>
                                <div className={cls.featureText}>
                                    <span className={cls.strong}>{step.title}</span>
                                    <span className={cls.muted}>{step.text}</span>
                                </div>
                            </li>
                        ))}
                    </ol>
                    <a href={LINKS.docs} className={cls.textLink}>
                        Read the quickstart
                    </a>
                </div>

                <div className={cls.codeCard}>
                    <div role="tablist" aria-label="Code examples" className={cls.tabs}>
                        {TABS.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                role="tab"
                                id={`tab-${item.key}`}
                                aria-controls="code-panel"
                                aria-selected={tab === item.key}
                                className={cls.tab}
                                onClick={() => setTab(item.key)}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                    <div id="code-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
                        <CodeBlock className={cls.code}>
                            <current.Snippet />
                        </CodeBlock>
                    </div>
                </div>
            </PageContainer>

            <section aria-labelledby="faq-title" className={cls.band}>
                <PageContainer className={clsx(cls.pad, cls.side)}>
                    <h2 id="faq-title" className={cls.h2}>
                        Questions
                    </h2>
                    <div className={cls.faq}>
                        {FAQ.map((item, index) => (
                            <details key={item.q} open={index === 0}>
                                <summary>
                                    {item.q}
                                    <Icon name="chevronDown" size={20} className={cls.chevron} />
                                </summary>
                                <p>{item.a}</p>
                            </details>
                        ))}
                    </div>
                </PageContainer>
            </section>

            <PageContainer as="section" aria-labelledby="cta-title" className={cls.ctaWrap}>
                <div className={cls.cta}>
                    <div className={cls.ctaGlow} aria-hidden="true" />
                    <div className={cls.ctaText}>
                        <h2 id="cta-title" className={cls.h2}>
                            Make your first fake payment
                        </h2>
                        <p className={cls.muted}>Sign up, create a project, copy the key. That&apos;s the whole setup.</p>
                    </div>
                    <Button href={LINKS.signup} className={cls.ctaButton}>
                        Create a project
                    </Button>
                </div>
            </PageContainer>
        </main>
    );
}
