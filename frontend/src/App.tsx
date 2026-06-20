import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ViolationsPage from './pages/ViolationsPage';
import HotspotsPage from './pages/HotspotsPage';
import EnforcementPage from './pages/EnforcementPage';
import PredictionsPage from './pages/PredictionsPage';
import DetectionPage from './pages/DetectionPage';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="violations" element={<ViolationsPage />} />
        <Route path="hotspots" element={<HotspotsPage />} />
        <Route path="enforcement" element={<EnforcementPage />} />
        <Route path="predictions" element={<PredictionsPage />} />
        <Route path="detection" element={<DetectionPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
