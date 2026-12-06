import { z } from 'zod';

const webhookUrl = z.union([
    z.literal(''),
    z.url({ protocol: /^https?$/, error: 'Enter a full address, starting with http:// or https://' }),
]);

export const newProjectSchema = z.object({
    name: z.string().trim().min(1, 'Enter a project name.').max(100, 'At most 100 characters.'),
    webhookUrl,
});

export const webhookUrlSchema = z.object({ webhookUrl });

export type NewProjectValues = z.infer<typeof newProjectSchema>;
export type WebhookUrlValues = z.infer<typeof webhookUrlSchema>;
