export type User = {
    id: string;
    object: 'user';
    email: string;
    /** Empty until set on the Account page */
    name: string | null;
    createdAt: string;
};
