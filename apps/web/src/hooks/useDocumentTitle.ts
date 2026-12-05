import { useEffect } from 'react';

/** Sets the tab title; pages pass their own, e.g. "Payments · Ticketember" */
export function useDocumentTitle(title: string) {
    useEffect(() => {
        document.title = title.includes('FakePay') ? title : `${title} · FakePay`;
    }, [title]);
}
