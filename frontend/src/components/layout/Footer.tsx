import { Link } from 'react-router-dom';
import { BrandMark } from '../ui/BrandMark';

export function Footer() {
  return (
    <footer className="border-t border-beige bg-forest-dark text-ivory-soft">
      <div className="container-site py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandMark className="h-8 w-8" />
              <div>
                <span className="block font-serif text-lg font-semibold text-ivory-soft">
                  Give2Learn
                </span>
                <span className="block text-[11px] uppercase tracking-[0.14em] text-gold-soft/90">
                  Give Hope. Support Students. Build Trust.
                </span>
              </div>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ivory/75">
              An educational charity platform connecting donors with verified university
              students and campus-wide initiatives across Ethiopia. Financial records are
              designed for transparent verification on the Ethereum Sepolia testnet.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-gold-soft">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ivory/80">
              <li>
                <Link to="/campaigns" className="hover:text-ivory-soft">
                  Explore Campaigns
                </Link>
              </li>
              <li>
                <Link to="/campaigns?type=individual" className="hover:text-ivory-soft">
                  Individual Support
                </Link>
              </li>
              <li>
                <Link to="/campaigns?type=university" className="hover:text-ivory-soft">
                  University-Wide Funds
                </Link>
              </li>
              <li>
                <Link to="/transparency" className="hover:text-ivory-soft">
                  Transparency Ledger
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-gold-soft">
              Portals
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ivory/80">
              <li>
                <Link to="/student" className="hover:text-ivory-soft">
                  Student Portal
                </Link>
              </li>
              <li>
                <Link to="/donor" className="hover:text-ivory-soft">
                  Donor Portal
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-ivory-soft">
                  Admin Console
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-ivory-soft">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-gold-soft">
              Important Notice
            </h3>
            <p className="mt-4 text-xs leading-relaxed text-ivory/70">
              This release uses <strong className="text-ivory-soft">Ethereum Sepolia ETH</strong>{' '}
              for testnet donations only. Sepolia ETH has no real-world monetary value.
              Campaign targets are expressed in <strong className="text-ivory-soft">ETB</strong>{' '}
              without any fabricated exchange rate.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-ivory/70">
              Student personal documents are never placed on the blockchain.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-ivory/15 pt-6 text-xs text-ivory/60 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Give2Learn. Educational Web3 charity platform prototype.</p>
          <p>Phase 2 — Frontend design system &amp; responsive foundation.</p>
        </div>
      </div>
    </footer>
  );
}
