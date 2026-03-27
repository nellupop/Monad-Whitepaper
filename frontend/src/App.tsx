import { Navigate, Route, Routes } from 'react-router-dom';
import { Container } from '@mui/material';

import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AuctionDetailPage } from './pages/AuctionDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { CreateAuctionPage } from './pages/CreateAuctionPage';
import { AdminPage } from './pages/AdminPage';
import { useAuth } from './contexts/AuthContext';

function RequireAuth({ children }: { children: JSX.Element }) {
  const { isAuthed } = useAuth();
  if (!isAuthed) return <Navigate to="/" replace />;
  return children;
}

function RequireAdmin({ children }: { children: JSX.Element }) {
  const { user } = useAuth();
  if (!user?.is_admin) return <Navigate to="/" replace />;
  return children;
}

export function App() {
  return (
    <Layout>
      <Container sx={{ py: 3 }} maxWidth="lg">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/auctions/:id" element={<AuctionDetailPage />} />
          <Route
            path="/create"
            element={
              <RequireAuth>
                <CreateAuctionPage />
              </RequireAuth>
            }
          />
          <Route
            path="/dashboard"
            element={
              <RequireAuth>
                <DashboardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth>
                <RequireAdmin>
                  <AdminPage />
                </RequireAdmin>
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Container>
    </Layout>
  );
}
