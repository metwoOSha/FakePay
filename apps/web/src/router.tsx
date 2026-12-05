import { createBrowserRouter } from 'react-router';
import ForgotForm from '@/base/auth/ForgotForm';
import ForgotSent from '@/base/auth/ForgotSent';
import LoginForm from '@/base/auth/LoginForm';
import ResetForm from '@/base/auth/ResetForm';
import SignupForm from '@/base/auth/SignupForm';
import Docs from '@/base/site/Docs/Docs';
import Landing from '@/base/site/Landing/Landing';
import NotFound from '@/base/site/NotFound/NotFound';
import AuthLayout from '@/layout/AuthLayout/AuthLayout';
import SiteLayout from '@/layout/SiteLayout/SiteLayout';

export const router = createBrowserRouter([
    {
        element: <AuthLayout />,
        children: [
            { path: '/login', element: <LoginForm /> },
            { path: '/signup', element: <SignupForm /> },
            { path: '/forgot-password', element: <ForgotForm /> },
            { path: '/forgot-password/sent', element: <ForgotSent /> },
            { path: '/reset-password', element: <ResetForm /> },
        ],
    },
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
