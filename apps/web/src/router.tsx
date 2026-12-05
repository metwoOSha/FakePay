import { createBrowserRouter, Navigate } from 'react-router';
import ForgotForm from '@/base/auth/ForgotForm';
import CheckoutPage from '@/base/checkout/CheckoutPage';
import ForgotSent from '@/base/auth/ForgotSent';
import LoginForm from '@/base/auth/LoginForm';
import ResetForm from '@/base/auth/ResetForm';
import SignupForm from '@/base/auth/SignupForm';
import Docs from '@/base/site/Docs/Docs';
import Landing from '@/base/site/Landing/Landing';
import NotFound from '@/base/site/NotFound/NotFound';
import DashboardHome from '@/base/dashboard/Home/DashboardHome';
import PaymentPage from '@/base/dashboard/Payment/PaymentPage';
import PaymentsPage from '@/base/dashboard/Payments/PaymentsPage';
import ProjectsPage from '@/base/dashboard/Projects/ProjectsPage';
import SettingsPage from '@/base/dashboard/Settings/SettingsPage';
import WebhooksPage from '@/base/dashboard/Webhooks/WebhooksPage';
import AccountLayout from '@/layout/AccountLayout/AccountLayout';
import AuthLayout from '@/layout/AuthLayout/AuthLayout';
import DashboardLayout from '@/layout/DashboardLayout/DashboardLayout';
import RequireAuth from '@/layout/RequireAuth/RequireAuth';
import SiteLayout from '@/layout/SiteLayout/SiteLayout';

export const router = createBrowserRouter([
    { path: '/checkout/:paymentId', element: <CheckoutPage /> },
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
        element: <RequireAuth />,
        children: [
            { path: '/dashboard', element: <DashboardHome /> },
            { element: <AccountLayout />, children: [{ path: '/projects', element: <ProjectsPage /> }] },
            {
                path: '/projects/:projectId',
                element: <DashboardLayout />,
                children: [
                    { index: true, element: <Navigate to="payments" replace /> },
                    { path: 'payments', element: <PaymentsPage /> },
                    { path: 'payments/:paymentId', element: <PaymentPage /> },
                    { path: 'webhooks', element: <WebhooksPage /> },
                    { path: 'settings', element: <SettingsPage /> },
                ],
            },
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
