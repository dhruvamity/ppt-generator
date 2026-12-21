import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import {
    TaskChooseOrganization,
    TaskResetPassword,
    TaskSetupMFA,
    useAuth,
    useSession,
} from '@clerk/clerk-react';
import { Sparkles } from 'lucide-react';
import TopNavBar from './components/TopNavBar';
import Landing from './pages/Landing';
import ErrorBoundary from './components/ErrorBoundary';
import { Toaster } from 'react-hot-toast';

// Signed-in pages load on demand so the landing page ships without the editor, KaTeX or export bundle.
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Generator = lazy(() => import('./pages/Generator'));
const Templates = lazy(() => import('./pages/Templates'));
const ThumbnailStudio = lazy(() => import('./pages/ThumbnailStudio'));

function NotFound() {
    return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-[calc(100vh-4rem)] pt-16">
            <h1 className="text-6xl font-display-lg text-primary mb-4 font-bold">404</h1>
            <h2 className="text-2xl font-headline-md text-on-surface mb-4">Page Not Found</h2>
            <p className="text-on-surface-variant mb-8 max-w-md">The page you are looking for doesn't exist or has been moved.</p>
            <Link to="/" className="bg-primary text-on-primary font-label-md px-6 py-3 rounded-full hover:opacity-90 transition-opacity">
                Return Home
            </Link>
        </div>
    );
}

function AuthLoading() {
    return (
        <main
            role="status"
            aria-live="polite"
            className="flex flex-1 items-center justify-center px-6 pt-16 text-on-surface-variant"
        >
            Restoring your session…
        </main>
    );
}

function ProtectedRoute({ children }) {
    const { isLoaded, isSignedIn } = useAuth();
    const { isLoaded: isSessionLoaded, session } = useSession();

    if (!isLoaded || !isSessionLoaded) return <AuthLoading />;
    if (session?.status === 'pending') return <Navigate to="/session-tasks" replace />;
    if (!isSignedIn) return <Navigate to="/" replace />;

    return <Suspense fallback={<AuthLoading />}>{children}</Suspense>;
}

function HomeRoute() {
    const { isLoaded, isSignedIn } = useAuth();
    const { isLoaded: isSessionLoaded, session } = useSession();

    if (!isLoaded || !isSessionLoaded) return <AuthLoading />;
    if (session?.status === 'pending') return <Navigate to="/session-tasks" replace />;
    return isSignedIn ? <Navigate to="/dashboard" replace /> : <Landing />;
}

function SessionTasksRoute() {
    const { isLoaded, session } = useSession();

    if (!isLoaded) return <AuthLoading />;
    if (session?.status !== 'pending') {
        return <Navigate to={session ? '/dashboard' : '/'} replace />;
    }

    const taskProps = { redirectUrlComplete: '/dashboard' };
    const currentTask = session.currentTask?.key;

    return (
        <main className="flex flex-1 items-center justify-center px-6 pt-20 pb-12">
            {currentTask === 'choose-organization' && <TaskChooseOrganization {...taskProps} />}
            {currentTask === 'reset-password' && <TaskResetPassword {...taskProps} />}
            {currentTask === 'setup-mfa' && <TaskSetupMFA {...taskProps} />}
            {!currentTask && <AuthLoading />}
        </main>
    );
}

function AppShell() {
    const location = useLocation();
    const isLanding = location.pathname === '/';

    return (
        <div className="bg-background text-on-background font-body-md min-h-screen flex flex-col relative overflow-x-hidden selection:bg-primary-container selection:text-on-primary-container">
            <TopNavBar />

            <Routes>
                <Route path="/" element={<HomeRoute />} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/generator" element={<ProtectedRoute><Generator /></ProtectedRoute>} />
                <Route path="/templates" element={<ProtectedRoute><Templates /></ProtectedRoute>} />
                <Route path="/thumbnails" element={<ProtectedRoute><ThumbnailStudio /></ProtectedRoute>} />
                <Route path="/session-tasks" element={<SessionTasksRoute />} />
                <Route path="*" element={<NotFound />} />
            </Routes>

            {!isLanding && (
                <footer className="mt-auto w-full border-t border-outline-variant bg-surface-container-lowest/70">
                    <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
                        <div className="flex items-center gap-4">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-on-surface">
                                <Sparkles size={13} className="text-primary" aria-hidden="true" /> Deckful Studio
                            </span>
                            <Link to="/dashboard" className="hover:text-primary transition-colors">Dashboard</Link>
                            <Link to="/generator" className="hover:text-primary transition-colors">Generator</Link>
                            <Link to="/templates" className="hover:text-primary transition-colors">Templates</Link>
                            <Link to="/thumbnails" className="hover:text-primary transition-colors">Thumbnails</Link>
                        </div>
                        <span>Made With Love From Dhruv sir</span>
                    </div>
                </footer>
            )}

            <Toaster
                position="bottom-right"
                toastOptions={{
                    style: {
                        background: '#16171a',
                        color: '#f3f2ee',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '14px',
                        fontSize: '13px',
                        boxShadow: '0 20px 40px -16px rgba(0,0,0,0.65)',
                    },
                }}
            />
        </div>
    );
}

export default function App() {
    return (
        <ErrorBoundary>
            <Router>
                <AppShell />
            </Router>
        </ErrorBoundary>
    );
}
