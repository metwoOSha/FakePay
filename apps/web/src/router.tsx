import { createBrowserRouter } from 'react-router';
import Landing from '@/base/site/Landing/Landing';
import SiteLayout from '@/layout/SiteLayout/SiteLayout';

export const router = createBrowserRouter([
    {
        element: <SiteLayout />,
        children: [{ path: '/', element: <Landing /> }],
    },
]);
