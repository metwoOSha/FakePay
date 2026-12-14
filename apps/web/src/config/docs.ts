export type HttpMethod = 'GET' | 'POST' | 'PATCH';

export type DocsLink = { slug: string; title: string; method?: HttpMethod };

export type DocsGroup = { title: string; links: DocsLink[] };

export type DocsSection = 'guides' | 'reference';

export const DOCS_BASE_URL = 'https://fakepay-dev.vercel.app';

export const DOCS_SOURCE_URL = 'https://github.com/metwoOSha/FakePay/blob/main/apps/web/src/content/docs';

export const GUIDES: DocsGroup[] = [
    {
        title: 'Get started',
        links: [
            { slug: 'introduction', title: 'Introduction' },
            { slug: 'quickstart', title: 'Quickstart' },
            { slug: 'how-it-works', title: 'How FakePay works' },
        ],
    },
    {
        title: 'Accept payments',
        links: [
            { slug: 'payments/create', title: 'Create a payment' },
            { slug: 'payments/statuses', title: 'Payment statuses' },
            { slug: 'payments/cancel', title: 'Cancel and expire' },
            { slug: 'payments/refunds', title: 'Refunds' },
            { slug: 'payments/idempotency', title: 'Idempotent requests' },
        ],
    },
    {
        title: 'Webhooks',
        links: [
            { slug: 'webhooks/receive', title: 'Receive webhooks' },
            { slug: 'webhooks/signatures', title: 'Verify signatures' },
            { slug: 'webhooks/retries', title: 'Retries and duplicates' },
            { slug: 'webhooks/localhost', title: 'Test on localhost' },
        ],
    },
    {
        title: 'Frameworks',
        links: [
            { slug: 'frameworks/nextjs', title: 'Next.js' },
            { slug: 'frameworks/nestjs', title: 'NestJS' },
            { slug: 'frameworks/express', title: 'Express' },
            { slug: 'frameworks/laravel', title: 'Laravel' },
            { slug: 'frameworks/fastapi', title: 'FastAPI' },
            { slug: 'frameworks/spring-boot', title: 'Spring Boot' },
        ],
    },
    {
        title: 'More',
        links: [
            { slug: 'checkout', title: 'Checkout and cards' },
            { slug: 'limits', title: 'Limits' },
            { slug: 'real-provider', title: 'Move to a real provider' },
            { slug: 'faq', title: 'FAQ' },
        ],
    },
];

export const REFERENCE: DocsGroup[] = [
    {
        title: 'Overview',
        links: [
            { slug: 'api', title: 'Introduction' },
            { slug: 'api/authentication', title: 'Authentication' },
            { slug: 'api/errors', title: 'Errors' },
            { slug: 'api/pagination', title: 'Pagination' },
            { slug: 'api/idempotency', title: 'Idempotent requests' },
            { slug: 'api/metadata', title: 'Metadata' },
        ],
    },
    {
        title: 'Payments',
        links: [
            { slug: 'api/payments/object', title: 'The payment object' },
            { slug: 'api/payments/create', title: 'Create a payment', method: 'POST' },
            { slug: 'api/payments/list', title: 'List payments', method: 'GET' },
            { slug: 'api/payments/retrieve', title: 'Retrieve a payment', method: 'GET' },
            { slug: 'api/payments/expire', title: 'Expire a payment', method: 'POST' },
            { slug: 'api/payments/refund', title: 'Refund a payment', method: 'POST' },
        ],
    },
    {
        title: 'Events',
        links: [
            { slug: 'api/events/object', title: 'The event object' },
            { slug: 'api/events/list', title: 'List events', method: 'GET' },
            { slug: 'api/events/retrieve', title: 'Retrieve an event', method: 'GET' },
            { slug: 'api/events/resend', title: 'Resend an event', method: 'POST' },
        ],
    },
    {
        title: 'Webhooks',
        links: [
            { slug: 'api/webhooks/event-types', title: 'Event types' },
            { slug: 'api/webhooks/signatures', title: 'Signatures' },
            { slug: 'api/webhooks/test', title: 'Send a test webhook', method: 'POST' },
        ],
    },
    {
        title: 'Project',
        links: [
            { slug: 'api/project/retrieve', title: 'Retrieve the project', method: 'GET' },
            { slug: 'api/project/update', title: 'Update the project', method: 'PATCH' },
        ],
    },
];

export function sectionOf(slug: string): DocsSection {
    return slug === 'api' || slug.startsWith('api/') ? 'reference' : 'guides';
}

export function groupsOf(section: DocsSection): DocsGroup[] {
    return section === 'reference' ? REFERENCE : GUIDES;
}

export function findLink(slug: string) {
    const groups = groupsOf(sectionOf(slug));
    for (const group of groups) {
        const index = group.links.findIndex((link) => link.slug === slug);
        if (index !== -1) return { group, link: group.links[index] };
    }
    return null;
}

export function neighbours(slug: string) {
    const links = groupsOf(sectionOf(slug)).flatMap((group) => group.links);
    const index = links.findIndex((link) => link.slug === slug);
    return { previous: index > 0 ? links[index - 1] : null, next: index !== -1 && index < links.length - 1 ? links[index + 1] : null };
}

export const docsPath = (slug: string) => `/docs/${slug}`;
