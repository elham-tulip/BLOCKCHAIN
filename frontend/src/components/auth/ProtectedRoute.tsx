import { Link, Navigate, useLocation } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/auth';
import { NoticeBanner } from '../ui/NoticeBanner';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { isConfigured, loading, user, profile, signOut } = useAuth();
  const location = useLocation();

  if (!isConfigured) {
    return (
      <div className="container-site max-w-2xl py-16">
        <NoticeBanner tone="gold" title="Supabase Configuration Required">
          This protected portal requires Supabase Authentication. Copy{' '}
          <code className="rounded bg-ivory px-1.5 py-0.5 text-xs">frontend/.env.example</code>{' '}
          to <code className="rounded bg-ivory px-1.5 py-0.5 text-xs">frontend/.env</code>,
          add your <strong>VITE_SUPABASE_URL</strong> and{' '}
          <strong>VITE_SUPABASE_ANON_KEY</strong>, and run the SQL migrations in{' '}
          <code className="rounded bg-ivory px-1.5 py-0.5 text-xs">supabase/migrations/</code>.
        </NoticeBanner>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/login" className="btn-primary">
            Go to Sign In
          </Link>
          <Link to="/" className="btn-secondary">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container-site py-20 text-center">
        <p className="text-sm font-medium text-charcoal-muted">Verifying your session…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!profile) {
    return (
      <div className="container-site max-w-xl py-16 text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-forest-dark">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-charcoal">
          Profile Not Ready
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
          Your account signed in, but your profile row could not be loaded. Make sure the
          Supabase migrations (including{' '}
          <code className="rounded bg-ivory-deep px-1 py-0.5 text-xs">004_auth_trigger.sql</code>)
          have been executed.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={() => void signOut()} className="btn-secondary">
            Sign Out
          </button>
          <Link to="/" className="btn-primary">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  if (!profile.is_active) {
    return (
      <div className="container-site max-w-xl py-16 text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-forest-dark">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-charcoal">
          Account Inactive
        </h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          This account has been deactivated by an administrator.
        </p>
        <button type="button" onClick={() => void signOut()} className="btn-secondary mt-6">
          Sign Out
        </button>
      </div>
    );
  }

  if (!allowedRoles.includes(profile.role)) {
    return (
      <div className="container-site max-w-xl py-16 text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-forest-dark">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-charcoal">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
          You are signed in as <strong className="capitalize text-charcoal">{profile.role}</strong>,
          which does not have permission to view this area.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to={profile.role === 'admin' ? '/admin' : profile.role === 'student' ? '/student' : '/'}
            className="btn-primary"
          >
            Go to My Portal
          </Link>
          <Link to="/" className="btn-secondary">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
