import { createBrowserRouter, Navigate } from 'react-router';
import Landing from '@/base/site/Landing/Landing';
import AuthLayout from '@/layout/AuthLayout/AuthLayout';
import RequireAuth from '@/layout/RequireAuth/RequireAuth';
import SiteLayout from '@/layout/SiteLayout/SiteLayout';

/** A page loaded on demand: the landing stays in the first bundle, the rest comes when opened */
const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({ Component: (await load()).default });

export const router = createBrowserRouter([
    { path: '/checkout/:paymentId', lazy: page(() => import('@/base/checkout/CheckoutPage')) },
    {
        element: <AuthLayout />,
        children: [
            { path: '/login', lazy: page(() => import('@/base/auth/LoginForm')) },
            { path: '/signup', lazy: page(() => import('@/base/auth/SignupForm')) },
            { path: '/forgot-password', lazy: page(() => import('@/base/auth/ForgotForm')) },
            { path: '/forgot-password/sent', lazy: page(() => import('@/base/auth/ForgotSent')) },
            { path: '/reset-password', lazy: page(() => import('@/base/auth/ResetForm')) },
        ],
    },
    {
        element: <RequireAuth />,
        children: [
            { path: '/dashboard', lazy: page(() => import('@/base/dashboard/Home/DashboardHome')) },
            {
                lazy: page(() => import('@/layout/AccountLayout/AccountLayout')),
                children: [
                    { path: '/projects', lazy: page(() => import('@/base/dashboard/Projects/ProjectsPage')) },
                    { path: '/account', lazy: page(() => import('@/base/dashboard/Account/AccountPage')) },
                ],
            },
            {
                path: '/projects/:projectId',
                lazy: page(() => import('@/layout/DashboardLayout/DashboardLayout')),
                children: [
                    { index: true, element: <Navigate to="payments" replace /> },
                    { path: 'payments', lazy: page(() => import('@/base/dashboard/Payments/PaymentsPage')) },
                    { path: 'payments/:paymentId', lazy: page(() => import('@/base/dashboard/Payment/PaymentPage')) },
                    { path: 'webhooks', lazy: page(() => import('@/base/dashboard/Webhooks/WebhooksPage')) },
                    { path: 'settings', lazy: page(() => import('@/base/dashboard/Settings/SettingsPage')) },
                ],
            },
        ],
    },
    {
        element: <SiteLayout />,
        children: [
            { path: '/', element: <Landing /> },
            { path: '*', lazy: page(() => import('@/base/site/NotFound/NotFound')) },
        ],
    },
    {
        path: '/docs',
        lazy: page(() => import('@/base/site/Docs/DocsLayout')),
        children: [
            { index: true, lazy: page(() => import('@/base/site/Docs/DocsHome')) },
            {
                path: '*',
                lazy: async () => {
                    const { default: Component, loader } = await import('@/base/site/Docs/DocPage');
                    return { Component, loader };
                },
            },
        ],
    },
]);
