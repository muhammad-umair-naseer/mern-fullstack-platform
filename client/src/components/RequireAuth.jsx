import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Waits for the initial /auth/me check before deciding, so a signed-in learner
// refreshing a lesson page is never bounced to the login screen.
const RequireAuth = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="lx-route-loading" role="status" aria-label="Loading page">
        <span />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;

  return children;
};

export default RequireAuth;
