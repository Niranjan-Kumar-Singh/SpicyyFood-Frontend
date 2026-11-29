import PropTypes from 'prop-types';
import { Navigate, useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { user, loading } = useUser();
  const location = useLocation();

  if (loading) {
    return (
      <div className="page-status-state" role="status" aria-live="polite">
        Checking session…
      </div>
    );
  }

  if (!user) {
    // Save the attempted URL so LoginPage can redirect back after login
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requireAdmin && !user.isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
};

ProtectedRoute.propTypes = {
  children: PropTypes.node.isRequired,
  requireAdmin: PropTypes.bool,
};

export default ProtectedRoute;
