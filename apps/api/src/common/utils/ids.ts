import { customAlphabet } from 'nanoid';

const randomPart = customAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', 24);

/** Ids with a type prefix, like Stripe: pay_4fQ…, evt_9Zk… */
export type IdPrefix = 'usr' | 'ses' | 'pwr' | 'proj' | 'pay' | 'evt';

export function newId(prefix: IdPrefix): string {
    return `${prefix}_${randomPart()}`;
}
