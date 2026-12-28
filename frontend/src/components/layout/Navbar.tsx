import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandMark } from '../ui/BrandMark';

const NAV_LINKS = [
  { to: '/campaigns', label: 'Campaigns' },
  { to: '/transparency', label: 'Transparency' },
  { to: '/#how-it-works', label: 'How It Works' },
  { to: '/#trust', label: 'Verification & Trust' },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const portalTarget =
    profile?.role === 'admin'
      ? { to: '/admin', label: 'Admin Console' }
      : { to: '/student', label: 'Student Portal' };

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-beige bg-ivory/95 backdrop-blur-sm">
      <div className="bg-forest px-4 py-1.5 text-center text-xs text-ivory-soft">
        <span className="font-medium text-gold-soft">Give2Learn Testnet:</span>{' '}
        Student applications, admin verification &amp; MetaMask integration active. Donations use Sepolia ETH only (no real money).
      </div>

      <div className="container-site flex h-16 items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-charcoal transition-opacity hover:opacity-90"
          aria-label="Give2Learn Home"
        >
          <BrandMark className="h-8 w-8 shrink-0" />
          <div className="leading-none">
            <span className="block font-serif text-lg font-semibold tracking-tight text-forest-dark">
              Give2Learn
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.14em] text-charcoal-subtle sm:block">
              Ethiopia Student Fund
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((item) =>
            item.to.startsWith('/#') ? (
              <a
                key={item.to}
                href={item.to}
                className="text-sm font-medium text-charcoal-muted transition-colors hover:text-forest"
              >
                {item.label}
              </a>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors hover:text-forest ${
                    isActive
                      ? 'text-forest underline decoration-gold underline-offset-8'
                      : 'text-charcoal-muted'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ),
          )}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <>
              <Link to={portalTarget.to} className="btn-secondary px-3.5 py-2 text-sm">
                {portalTarget.label}
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="btn-ghost px-3 py-2 text-sm"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost px-3.5 py-2 text-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary px-4 py-2 text-sm">
                Student Apply
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-beige text-charcoal hover:bg-beige/40 md:hidden"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div id="mobile-nav" className="border-t border-beige bg-ivory-soft md:hidden">
          <nav className="container-site flex flex-col gap-1 py-4" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) =>
              item.to.startsWith('/#') ? (
                <a
                  key={item.to}
                  href={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md px-3 py-2.5 text-sm font-medium text-charcoal hover:bg-sage-soft hover:text-forest"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md px-3 py-2.5 text-sm font-medium text-charcoal hover:bg-sage-soft hover:text-forest"
                >
                  {item.label}
                </Link>
              ),
            )}
            <div className="my-2 border-t border-beige" />
            <div className="flex flex-col gap-2 pt-1">
              {user ? (
                <>
                  <Link
                    to={portalTarget.to}
                    onClick={() => setMenuOpen(false)}
                    className="btn-primary w-full"
                  >
                    {portalTarget.label}
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="btn-secondary w-full"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="btn-secondary w-full"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="btn-primary w-full"
                  >
                    Student Apply
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
