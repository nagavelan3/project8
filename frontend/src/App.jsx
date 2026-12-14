import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import Layout from './components/layout/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CreateRequestPage from './pages/CreateRequestPage';
import RequestDetailsPage from './pages/RequestDetailsPage';
import AllRequestsPage from './pages/AllRequestsPage';
import ApprovalDashboardPage from './pages/ApprovalDashboardPage';
import TaskManagementPage from './pages/TaskManagementPage';
import NotificationCenterPage from './pages/NotificationCenterPage';

function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="requests/new" element={<ProtectedRoute roles={['requester']}><CreateRequestPage /></ProtectedRoute>} />
        <Route path="requests/:id" element={<RequestDetailsPage />} />
        <Route path="requests" element={<AllRequestsPage />} />
        <Route path="approvals" element={<ProtectedRoute roles={['manager']}><ApprovalDashboardPage /></ProtectedRoute>} />
        <Route path="tasks" element={<ProtectedRoute roles={['support','manager']}><TaskManagementPage /></ProtectedRoute>} />
        <Route path="notifications" element={<NotificationCenterPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <AppRoutes />
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
