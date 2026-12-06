import { Link } from 'react-router';
import CodeBlock, { Key, Line, Str } from '@/components/CodeBlock/CodeBlock';
import Notice from '@/components/Notice/Notice';
import PageContainer from '@/components/PageContainer/PageContainer';
import { LINKS } from '@/config/links';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import cls from './Docs.module.css';
import { useActiveSection } from './useActiveSection';

const SECTIONS = [
    { id: 'project', title: 'Create a project' },
    { id: 'env', title: 'Add the secrets to .env' },
    { id: 'create', title: 'Create a payment' },
    { id: 'webhooks', title: 'Handle webhooks' },
] as const;

const SECTION_IDS = SECTIONS.map((section) => section.id);

const EVENTS = [
    { type: 'payment.succeeded', when: 'The buyer paid.' },
    { type: 'payment.expired', when: 'Time ran out, or you cancelled the payment.' },
    { type: 'payment.refunded', when: 'You refunded a paid payment.' },
];

const ENV = `FAKEPAY_URL=${window.location.origin}
FAKEPAY_KEY=sk_test_…
FAKEPAY_WEBHOOK_SECRET=whsec_…`;

const CREATE = `const res = await fetch(\`\${process.env.FAKEPAY_URL}/v1/payments\`, {
  method: 'POST',
  headers: {
    Authorization: \`Bearer \${process.env.FAKEPAY_KEY}\`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    amount: 45000,
    currency: 'UAH',
    orderReference: order.code,
    expiresAt: order.holdUntil,
    successUrl: \`\${APP_URL}/orders/\${order.id}\`,
    cancelUrl: \`\${APP_URL}/checkout/\${order.id}\`,
  }),
});

const { checkoutUrl } = await res.json();
return redirect(checkoutUrl);`;

const HOOK = `app.post('/webhooks/fakepay', (req, res) => {
  if (!verifySignature(req)) return res.sendStatus(400);

  const { type, data } = req.body;
  if (type === 'payment.succeeded') markPaid(data.payment.orderReference);
  if (type === 'payment.expired') releaseSeats(data.payment.orderReference);
  res.sendStatus(200);
});`;

function Heading({ id, step, children }: { id: string; step: number; children: string }) {
    return (
        <h2 id={id} className={cls.h2}>
            <span className={cls.step} aria-hidden="true">
                {step}
            </span>
            {children}
        </h2>
    );
}

/** Docs: for now one page, the quickstart. The full API is in the API reference. */
export default function Docs() {
    useDocumentTitle('Quickstart · FakePay docs');
    const active = useActiveSection(SECTION_IDS);

    return (
        <PageContainer className={cls.layout}>
            <aside className={cls.sideCol}>
                <nav className={cls.side} aria-label="Docs">
                    <div className={cls.group}>
                        <span className={cls.groupTitle}>Get started</span>
                        <Link to={LINKS.docs} aria-current="page">
                            Quickstart
                        </Link>
                    </div>
                    <div className={cls.group}>
                        <span className={cls.groupTitle}>Reference</span>
                        <a href={LINKS.apiReference}>API reference</a>
                        <a href={`${LINKS.github}#readme`}>README on GitHub</a>
                    </div>
                </nav>
            </aside>

            <main id="main" className={cls.main}>
                <p className={cls.eyebrow}>Get started</p>
                <h1 className={cls.h1}>Quickstart</h1>
                <p className={cls.lead}>
                    Connect FakePay to your app in four steps. Your server creates a payment, the buyer pays on the FakePay page, and a
                    webhook tells your server it&apos;s paid.
                </p>

                <Notice className={cls.notice}>
                    FakePay moves no money. Any 16 digits pay. Use it for pet projects, demos and tests, never with a real card.
                </Notice>

                <Heading id="project" step={1}>
                    Create a project
                </Heading>
                <p>
                    <Link to={LINKS.signup}>Sign up</Link>, then press <b>New project</b> and name it after your app. FakePay shows two
                    secrets: the API key and the webhook signing secret. The API key is shown once, so copy it right away.
                </p>

                <Heading id="env" step={2}>
                    Add the secrets to .env
                </Heading>
                <p>Your server reads them from the environment. Never send them to the browser.</p>
                <CodeBlock title=".env" copyText={ENV} className={cls.code}>
                    <Line>
                        <Key>FAKEPAY_URL</Key>=<Str>{window.location.origin}</Str>
                    </Line>
                    <Line>
                        <Key>FAKEPAY_KEY</Key>=<Str>sk_test_…</Str>
                    </Line>
                    <Line>
                        <Key>FAKEPAY_WEBHOOK_SECRET</Key>=<Str>whsec_…</Str>
                    </Line>
                </CodeBlock>

                <Heading id="create" step={3}>
                    Create a payment
                </Heading>
                <p>
                    When the buyer clicks <b>Pay</b> in your app, create a payment and send them to{' '}
                    <code className={cls.inline}>checkoutUrl</code>. Amounts are in minor units: <code className={cls.inline}>45000</code>{' '}
                    is ₴450.00.
                </p>
                <CodeBlock title="server.ts" copyText={CREATE} className={cls.code}>
                    <Line>
                        <Key>const</Key> res = <Key>await</Key> fetch(<Str>{'`${process.env.FAKEPAY_URL}/v1/payments`'}</Str>, {'{'}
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
                        amount: <Str>45000</Str>,
                    </Line>
                    <Line indent={4}>
                        currency: <Str>&apos;UAH&apos;</Str>,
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
                    <Line />
                    <Line>
                        <Key>const</Key> {'{ checkoutUrl }'} = <Key>await</Key> res.json();
                    </Line>
                    <Line>
                        <Key>return</Key> redirect(checkoutUrl);
                    </Line>
                </CodeBlock>
                <p>
                    The payment starts as <code className={cls.inline}>pending</code>. If the buyer doesn&apos;t pay before{' '}
                    <code className={cls.inline}>expiresAt</code>, it becomes <code className={cls.inline}>expired</code>. If your app
                    cancels the order first, close the payment with <code className={cls.inline}>POST /v1/payments/:id/expire</code>.
                </p>

                <Heading id="webhooks" step={4}>
                    Handle webhooks
                </Heading>
                <p>
                    FakePay calls your webhook URL every time a payment changes. Check the signature first, then update the order. Answer
                    2xx, or FakePay tries again later.
                </p>
                <CodeBlock title="webhooks.ts" copyText={HOOK} className={cls.code}>
                    <Line>
                        app.post(<Str>&apos;/webhooks/fakepay&apos;</Str>, (req, res) =&gt; {'{'}
                    </Line>
                    <Line indent={2}>
                        <Key>if</Key> (!verifySignature(req)) <Key>return</Key> res.sendStatus(<Str>400</Str>);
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
                    <Line indent={2}>
                        res.sendStatus(<Str>200</Str>);
                    </Line>
                    <Line>{'});'}</Line>
                </CodeBlock>

                <div className={cls.tableWrap}>
                    <table className={cls.table}>
                        <thead>
                            <tr>
                                <th scope="col">Event</th>
                                <th scope="col">When it comes</th>
                            </tr>
                        </thead>
                        <tbody>
                            {EVENTS.map((event) => (
                                <tr key={event.type}>
                                    <td>
                                        <code className={cls.inline}>{event.type}</code>
                                    </td>
                                    <td>{event.when}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className={cls.small}>
                    How to check the signature, retries and every endpoint are in the <a href={LINKS.apiReference}>API reference</a> and the{' '}
                    <a href={`${LINKS.github}#readme`}>README</a>. That&apos;s it: make a payment in your app and watch it appear in the
                    dashboard.
                </p>
            </main>

            <aside className={cls.tocCol}>
                <nav className={cls.toc} aria-label="On this page">
                    <span className={cls.tocTitle}>On this page</span>
                    {SECTIONS.map((section) => (
                        <a key={section.id} href={`#${section.id}`} aria-current={active === section.id ? 'location' : undefined}>
                            {section.title}
                        </a>
                    ))}
                </nav>
            </aside>
        </PageContainer>
    );
}
