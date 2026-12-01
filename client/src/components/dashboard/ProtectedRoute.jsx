// Pemilik: Ardy. Guard route dashboard agar hanya guru terautentikasi yang bisa mengakses.
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/dashboard/login" replace />;
  }
  return <Outlet />;
}
