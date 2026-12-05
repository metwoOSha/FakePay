import { createBrowserRouter } from 'react-router';
import Docs from '@/base/site/Docs/Docs';
import Landing from '@/base/site/Landing/Landing';
import NotFound from '@/base/site/NotFound/NotFound';
import SiteLayout from '@/layout/SiteLayout/SiteLayout';

export const router = createBrowserRouter([
    {
        element: <SiteLayout />,
        children: [
            { path: '/', element: <Landing /> },
            { path: '*', element: <NotFound /> },
        ],
    },
    {
        element: <SiteLayout footer={false} />,
        children: [{ path: '/docs', element: <Docs /> }],
    },
]);
