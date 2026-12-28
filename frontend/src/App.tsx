import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WalletProvider } from './context/WalletContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { SiteLayout } from './components/layout/SiteLayout';
import { HomePage } from './pages/public/HomePage';
import { CampaignsPage } from './pages/public/CampaignsPage';
import { CampaignDetailPage } from './pages/public/CampaignDetailPage';
import { TransparencyPage } from './pages/public/TransparencyPage';
import { LoginPage, RegisterPage } from './pages/public/AuthPages';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { DonorPortalPage } from './pages/portals/PortalPreviewPages';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);

  return null;
}

export function App() {
  return (
    <AuthProvider>
      <WalletProvider>
        <SiteLayout>
          <ScrollToTop />
          <Routes>
            {/* Public routes (no account required for visitors or donors) */}
            <Route path="/" element={<HomePage />} />
            <Route path="/campaigns" element={<CampaignsPage />} />
            <Route path="/campaigns/:slug" element={<CampaignDetailPage />} />
            <Route path="/transparency" element={<TransparencyPage />} />
            <Route path="/donor" element={<DonorPortalPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected student route */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Protected administrator route */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </SiteLayout>
      </WalletProvider>
    </AuthProvider>
  );
}

export default App;
