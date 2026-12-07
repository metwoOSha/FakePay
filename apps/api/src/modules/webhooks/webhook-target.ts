import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { BadRequestException } from '@nestjs/common';

/** Addresses inside the server's own network: loopback, private ranges, link-local (cloud metadata), and the like */
const PRIVATE = new BlockList();
for (const [network, prefix] of [
    ['0.0.0.0', 8],
    ['10.0.0.0', 8],
    ['100.64.0.0', 10],
    ['127.0.0.0', 8],
    ['169.254.0.0', 16],
    ['172.16.0.0', 12],
    ['192.168.0.0', 16],
    ['224.0.0.0', 4],
    ['240.0.0.0', 4],
] as const) {
    PRIVATE.addSubnet(network, prefix, 'ipv4');
}
for (const [network, prefix] of [
    ['::', 128],
    ['::1', 128],
    ['fc00::', 7],
    ['fe80::', 10],
] as const) {
    PRIVATE.addSubnet(network, prefix, 'ipv6');
}

export const PRIVATE_ADDRESS_ERROR = 'The webhook URL points to a private network address';

export function isPrivateAddress(ip: string): boolean {
    // An IPv4 address written as IPv6, "::ffff:127.0.0.1"
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1];
    if (mapped) return isPrivateAddress(mapped);

    const family = isIP(ip);
    if (family === 0) return false;
    return PRIVATE.check(ip, family === 4 ? 'ipv4' : 'ipv6');
}

/** What can be told from the URL alone: localhost or a private IP written in it */
function hostIsPrivate(url: URL): boolean {
    const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    return host === 'localhost' || host.endsWith('.localhost') || isPrivateAddress(host);
}

/** When the URL is saved: a clear answer for an address that can never get webhooks */
export function assertPublicWebhookUrl(webhookUrl: string | null | undefined, allowPrivate: boolean): void {
    if (!webhookUrl || allowPrivate) return;

    if (hostIsPrivate(new URL(webhookUrl))) {
        throw new BadRequestException('Webhook URL: use a public address, not localhost or a private network');
    }
}

/**
 * Right before sending: a public-looking name can still point inside the network, so the name is looked up
 * and every address it gives is checked. Returns why the URL can't be used, or null.
 */
export async function privateWebhookTarget(webhookUrl: string): Promise<string | null> {
    const url = new URL(webhookUrl);
    if (hostIsPrivate(url)) return PRIVATE_ADDRESS_ERROR;

    try {
        const addresses = await lookup(url.hostname.replace(/^\[|\]$/g, ''), { all: true });
        return addresses.some(({ address }) => isPrivateAddress(address)) ? PRIVATE_ADDRESS_ERROR : null;
    } catch {
        // An unknown name fails the request itself, with the usual retries
        return null;
    }
}
