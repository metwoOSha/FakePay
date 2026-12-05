export type Project = {
    id: string;
    object: 'project';
    name: string;
    /** First characters of the secret key, e.g. "sk_test_4fQ…" */
    apiKeyPrefix: string;
    webhookUrl: string | null;
    createdAt: string;
};

/** What the owner sees when opening one project */
export type ProjectDetails = Project & { webhookSecret: string };

/** Right after creating a project or rotating the key: the only time the key is shown */
export type ProjectWithKey = ProjectDetails & { secretKey: string };
