import { assertPublicWebhookUrl, isPrivateAddress, PRIVATE_ADDRESS_ERROR, privateWebhookTarget } from './webhook-target.js';

describe('Webhook addresses', () => {
    it('knows the private and the public ones', () => {
        for (const ip of [
            '127.0.0.1',
            '10.1.2.3',
            '172.16.0.1',
            '192.168.1.1',
            '169.254.169.254',
            '0.0.0.0',
            '::1',
            'fd00::1',
            '::ffff:127.0.0.1',
        ]) {
            expect(isPrivateAddress(ip), ip).toBe(true);
        }
        for (const ip of ['8.8.8.8', '172.32.0.1', '2606:4700:4700::1111', 'webhook.site']) {
            expect(isPrivateAddress(ip), ip).toBe(false);
        }
    });

    it('turns down localhost and private IPs when they are not allowed', () => {
        for (const url of [
            'http://localhost:4000/hook',
            'http://api.localhost/hook',
            'http://127.0.0.1/hook',
            'http://[::1]/hook',
            'http://169.254.169.254/latest',
        ]) {
            expect(() => assertPublicWebhookUrl(url, false), url).toThrow('use a public address');
        }
        expect(() => assertPublicWebhookUrl('https://webhook.site/1', false)).not.toThrow();
        expect(() => assertPublicWebhookUrl('http://localhost:4000/hook', true)).not.toThrow();
        expect(() => assertPublicWebhookUrl(null, false)).not.toThrow();
    });

    it('looks the name up before sending', async () => {
        await expect(privateWebhookTarget('http://localhost:4000/hook')).resolves.toBe(PRIVATE_ADDRESS_ERROR);
        await expect(privateWebhookTarget('https://93.184.215.14/hook')).resolves.toBeNull();
    });
});
