import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Wallet } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandMark } from '../../components/ui/BrandMark';
import { NoticeBanner } from '../../components/ui/NoticeBanner';

export function LoginPage() {
  const { isConfigured, user, profile, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (user && profile) {
    const fallback =
      profile.role === 'admin' ? '/admin' : profile.role === 'student' ? '/student' : '/campaigns';
    return <Navigate to={redirectTo ?? fallback} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    const { error } = await signIn(email, password);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    if (redirectTo) {
      navigate(redirectTo, { replace: true });
    }
  };

  return (
    <div className="py-12 sm:py-16">
      <div className="container-site max-w-md">
        <div className="rounded-card border border-beige bg-ivory-soft p-7 shadow-subtle sm:p-8">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-8 w-8" />
            <span className="font-serif text-xl font-semibold text-forest-dark">
              Give2Learn
            </span>
          </div>

          <h1 className="mt-6 font-serif text-2xl font-semibold text-charcoal">
            Sign in to your account
          </h1>
          <p className="mt-1.5 text-sm text-charcoal-muted">
            Students sign in to submit and track assistance applications. Administrators
            sign in with accounts assigned directly by the project owner.
          </p>

          {!isConfigured && (
            <NoticeBanner tone="gold" title="Supabase Keys Not Set Yet" className="mt-5">
              Copy <code className="rounded bg-ivory px-1 text-xs">frontend/.env.example</code>{' '}
              to <code className="rounded bg-ivory px-1 text-xs">frontend/.env</code> and add{' '}
              <strong>VITE_SUPABASE_URL</strong> and <strong>VITE_SUPABASE_ANON_KEY</strong>{' '}
              to enable live login.
            </NoticeBanner>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 rounded-md border border-gold/60 bg-gold-soft px-3.5 py-2.5 text-sm text-charcoal"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-charcoal">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu.et"
                className="mt-1.5 w-full rounded-md border border-beige bg-ivory px-3 py-2.5 text-sm text-charcoal focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-charcoal">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                minLength={8}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-md border border-beige bg-ivory px-3 py-2.5 text-sm text-charcoal focus:border-forest focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-2.5"
            >
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 rounded-md border border-sage-border bg-sage-soft/65 p-3.5 text-xs leading-relaxed text-forest-dark">
            <p className="flex items-center gap-1.5 font-semibold">
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              Donating? You do not need an account.
            </p>
            <p className="mt-1 text-charcoal-muted">
              Public visitors and donors can{' '}
              <Link to="/campaigns" className="font-medium text-forest underline">
                browse approved campaigns
              </Link>{' '}
              freely and connect MetaMask on Sepolia in Phase 7.
            </p>
          </div>

          <p className="mt-6 text-center text-sm text-charcoal-muted">
            Student without an account?{' '}
            <Link to="/register" className="font-medium text-forest hover:underline">
              Register as a student
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { isConfigured, user, profile, signUpStudent } = useAuth();

  const [fullName, setFullName] = useState('');
  const [university, setUniversity] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [createdImmediately, setCreatedImmediately] = useState(false);

  if (user && profile) {
    return <Navigate to={profile.role === 'admin' ? '/admin' : '/student'} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    const { error, needsEmailConfirmation } = await signUpStudent({
      email,
      password,
      fullName,
      university,
    });

    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    if (needsEmailConfirmation) {
      setConfirmationSent(true);
    } else {
      setCreatedImmediately(true);
    }
  };

  return (
    <div className="py-12 sm:py-16">
      <div className="container-site max-w-md">
        <div className="rounded-card border border-beige bg-ivory-soft p-7 shadow-subtle sm:p-8">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-8 w-8" />
            <span className="font-serif text-xl font-semibold text-forest-dark">
              Give2Learn
            </span>
          </div>

          <h1 className="mt-6 font-serif text-2xl font-semibold text-charcoal">
            Student registration
          </h1>
          <p className="mt-1.5 text-sm text-charcoal-muted">
            Create a student account to apply for financial assistance and upload private
            supporting documents. Administrator accounts cannot be created publicly.
          </p>

          {!isConfigured && (
            <NoticeBanner tone="gold" title="Supabase Keys Not Set Yet" className="mt-5">
              Add <strong>VITE_SUPABASE_URL</strong> and <strong>VITE_SUPABASE_ANON_KEY</strong>{' '}
              in <code className="rounded bg-ivory px-1 text-xs">frontend/.env</code> to enable
              live registration.
            </NoticeBanner>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 rounded-md border border-gold/60 bg-gold-soft px-3.5 py-2.5 text-sm text-charcoal"
            >
              {errorMessage}
            </div>
          )}

          {confirmationSent || createdImmediately ? (
            <div className="mt-6 rounded-card border border-sage-border bg-sage-soft p-5">
              <div className="flex items-start gap-2.5 text-forest-dark">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="font-serif text-lg font-semibold">
                    {confirmationSent ? 'Check your email' : 'Account created'}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-charcoal-muted">
                    {confirmationSent
                      ? `We sent a confirmation link to ${email}. After verifying your email, sign in to access your Student Portal.`
                      : 'Your student account is ready. You can now access the Student Portal.'}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Link to={confirmationSent ? '/login' : '/student'} className="btn-primary">
                      {confirmationSent ? 'Go to Sign In' : 'Open Student Portal'}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-medium text-charcoal">
                  Full name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="mt-1.5 w-full rounded-md border border-beige bg-ivory px-3 py-2.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-university" className="block text-sm font-medium text-charcoal">
                  University
                </label>
                <input
                  id="reg-university"
                  type="text"
                  required
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="e.g. Addis Ababa University"
                  className="mt-1.5 w-full rounded-md border border-beige bg-ivory px-3 py-2.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-charcoal">
                  Email address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu.et"
                  className="mt-1.5 w-full rounded-md border border-beige bg-ivory px-3 py-2.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-charcoal">
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5 w-full rounded-md border border-beige bg-ivory px-3 py-2.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-2.5"
              >
                {submitting ? 'Creating account…' : 'Create Student Account'}
              </button>
            </form>
          )}

          <div className="mt-6 rounded-md border border-sage-border bg-sage-soft/65 p-3.5 text-xs leading-relaxed text-forest-dark">
            <p className="flex items-center gap-1.5 font-semibold">
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              Want to donate instead?
            </p>
            <p className="mt-1 text-charcoal-muted">
              No donor account is needed.{' '}
              <Link to="/campaigns" className="font-medium text-forest underline">
                Explore campaigns
              </Link>{' '}
              and connect MetaMask when donations go live in Phase 7.
            </p>
          </div>

          <p className="mt-6 text-center text-sm text-charcoal-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-forest hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
