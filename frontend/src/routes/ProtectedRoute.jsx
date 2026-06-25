import { Navigate, useLocation } from 'react-router';
import { useSelector } from 'react-redux';
import { hasPermission } from '../utils/permissions.js';
import LoadingState from '../components/common/LoadingState.jsx';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, bootstrapping } = useSelector((state) => state.auth);
  const location = useLocation();

  if (bootstrapping) return <LoadingState />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export function RoleRoute({ children, permission }) {
  const { user } = useSelector((state) => state.auth);

  if (permission && !hasPermission(user?.role, permission)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
