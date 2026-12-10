import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ArchitecturalShell } from './ArchitecturalShell';
import { Navbar } from './Navbar';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  return <>{children}</>;
};

export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (!isAdmin) {
    return (
      <ArchitecturalShell rightTelemetry="403 // RESTRICTED">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-6">
          <div className="max-w-md w-full rounded-3xl p-8 border border-rose-500/30 glass-card text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-rose-400">
              403 ACCESS RESTRICTED
            </span>
            <h1 className="font-display text-2xl font-bold text-white mt-1 mb-2">
              Admin Privileges Required
            </h1>
            <p className="text-sm text-zinc-400 mb-6">
              This operations console is restricted to administrator accounts.
            </p>
            <Link
              to="/discover"
              className="inline-block rounded-full bg-[#D4FF33] text-black font-mono-tech text-xs font-bold tracking-[0.14em] uppercase px-6 py-3"
            >
              RETURN TO DISCOVER →
            </Link>
          </div>
        </main>
      </ArchitecturalShell>
    );
  }

  return <>{children}</>;
};
