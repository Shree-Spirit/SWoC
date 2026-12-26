import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

export default function RequireAuth({ children }) {
  const { user, checkSession } = useAuth();
  const location = useLocation();
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    checkSession().then((session) => { if (active) setStatus(session ? 'ready' : 'signed-out'); })
      .catch(() => { if (active) setStatus('signed-out'); });
    return () => { active = false; };
  }, [checkSession]);

  if (status === 'checking') return <div className="auth-route-loading" role="status">Checking your workspace access…</div>;
  if (status === 'signed-out' || !user) {
    const next = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace state={{ from: location }} />;
  }
  return children;
}
