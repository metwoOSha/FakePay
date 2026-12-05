import { createBrowserRouter } from 'react-router';
import Docs from '@/base/site/Docs/Docs';
import Landing from '@/base/site/Landing/Landing';
import SiteLayout from '@/layout/SiteLayout/SiteLayout';

export const router = createBrowserRouter([
    {
        element: <SiteLayout />,
        children: [{ path: '/', element: <Landing /> }],
    },
    {
        element: <SiteLayout footer={false} />,
        children: [{ path: '/docs', element: <Docs /> }],
    },
]);
