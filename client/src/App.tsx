import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { Spinner } from './components/ui/Spinner';

const LoginPage = lazy(() => import('./pages/auth/LoginPage').then(({ LoginPage }) => ({ default: LoginPage })));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage').then(({ RegisterPage }) => ({ default: RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage').then(({ ForgotPasswordPage }) => ({ default: ForgotPasswordPage })));
const PublicSurveyPage = lazy(() => import('./pages/public/PublicSurveyPage').then(({ PublicSurveyPage }) => ({ default: PublicSurveyPage })));
const DashboardRoot = lazy(() => import('./pages/dashboard/DashboardRoot').then(({ DashboardRoot }) => ({ default: DashboardRoot })));
const FormBuilderPage = lazy(() => import('./pages/dashboard/FormBuilderPage').then(({ FormBuilderPage }) => ({ default: FormBuilderPage })));
const LogicFlowPage = lazy(() => import('./pages/dashboard/LogicFlowPage').then(({ LogicFlowPage }) => ({ default: LogicFlowPage })));
const PreviewPage = lazy(() => import('./pages/dashboard/PreviewPage').then(({ PreviewPage }) => ({ default: PreviewPage })));
const AnalyticsPage = lazy(() => import('./pages/dashboard/AnalyticsPage').then(({ AnalyticsPage }) => ({ default: AnalyticsPage })));
const SubmissionsPage = lazy(() => import('./pages/dashboard/SubmissionsPage').then(({ SubmissionsPage }) => ({ default: SubmissionsPage })));
const ThemePage = lazy(() => import('./pages/dashboard/ThemePage').then(({ ThemePage }) => ({ default: ThemePage })));
const SettingsPage = lazy(() => import('./pages/dashboard/SettingsPage').then(({ SettingsPage }) => ({ default: SettingsPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then(({ NotFoundPage }) => ({ default: NotFoundPage })));

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><Spinner size="lg" /></div>}>
            <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Public Respondent Route */}
            <Route path="/s/:slug" element={<PublicSurveyPage />} />

            {/* Protected Dashboard Routes */}
            <Route path="/dashboard" element={<ProtectedRoute />}>
              <Route index element={<DashboardRoot />} />
              <Route path=":surveyId/builder" element={<FormBuilderPage />} />
              <Route path=":surveyId/logic" element={<LogicFlowPage />} />
              <Route path=":surveyId/preview" element={<PreviewPage />} />
              <Route path=":surveyId/analytics" element={<AnalyticsPage />} />
              <Route path=":surveyId/submissions" element={<SubmissionsPage />} />
              <Route path=":surveyId/theme" element={<ThemePage />} />
              <Route path=":surveyId/settings" element={<SettingsPage />} />
            </Route>

            {/* Default Redirects & 404 */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

