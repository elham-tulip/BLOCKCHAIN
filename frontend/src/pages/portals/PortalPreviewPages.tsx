import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Building2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  History,
  LayoutDashboard,
  Lock,
  RefreshCw,
  ShieldAlert,
  Users,
  Wallet,
} from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import {
  SEPOLIA_CHAIN_ID,
  getEtherscanAddressUrl,
  getEtherscanTxUrl,
} from '../../lib/blockchain/config';
import { formatShortAddress } from '../../lib/format';
import { Badge } from '../../components/ui/Badge';
import { NoticeBanner } from '../../components/ui/NoticeBanner';

interface PortalItem {
  title: string;
  description: string;
  phase: string;
  icon: typeof LayoutDashboard;
}

interface PortalShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  badgeLabel: string;
  noticeText: string;
  items: PortalItem[];
  primaryAction: { label: string; to: string };
}

function PortalShell({
  eyebrow,
  title,
  subtitle,
  badgeLabel,
  noticeText,
  items,
  primaryAction,
}: PortalShellProps) {
  return (
    <div className="py-12 sm:py-16">
      <div className="container-site">
        <div className="flex flex-col justify-between gap-4 border-b border-beige pb-8 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">{eyebrow}</p>
              <Badge tone="gold">{badgeLabel}</Badge>
            </div>
            <h1 className="section-heading mt-3">{title}</h1>
            <p className="section-lead">{subtitle}</p>
          </div>
          <Link to={primaryAction.to} className="btn-primary shrink-0">
            {primaryAction.label}
          </Link>
        </div>

        <NoticeBanner tone="sage" title="Implementation Status" className="mt-6">
          {noticeText}
        </NoticeBanner>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map(({ icon: Icon, title: cardTitle, description, phase }) => (
            <div key={cardTitle} className="surface-card flex flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-sage text-forest">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <Badge tone="neutral">{phase}</Badge>
              </div>
              <h2 className="mt-4 font-serif text-lg font-semibold text-charcoal">
                {cardTitle}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                {description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3 text-sm">
          <Link to="/student" className="btn-secondary">
            Student Portal
          </Link>
          <Link to="/donor" className="btn-secondary">
            Donor Portal
          </Link>
          <Link to="/admin" className="btn-secondary">
            Admin Console
          </Link>
        </div>
      </div>
    </div>
  );
}

export function StudentPortalPage() {
  return (
    <PortalShell
      eyebrow="Student Portal"
      title="Apply privately and track your campaign"
      subtitle="Dedicated workspace for Ethiopian university students requesting assistance."
      badgeLabel="UI Shell — Phase 2"
      noticeText="Protected by Supabase Auth and student role authorization starting in Phase 3. Full application forms and private document uploads activate in Phase 4."
      primaryAction={{ label: 'Browse Public Campaigns', to: '/campaigns' }}
      items={[
        {
          icon: FileText,
          title: 'Assistance Applications',
          description: 'Submit requests, choose support categories, explain circumstances, and set targets in ETB.',
          phase: 'Phase 4',
        },
        {
          icon: Lock,
          title: 'Private Document Uploads',
          description: 'Upload supporting documents securely to private Supabase Storage—never written on-chain.',
          phase: 'Phase 3–4',
        },
        {
          icon: ClipboardCheck,
          title: 'Status & Admin Feedback',
          description: 'Track review status and update applications when administrators request more details.',
          phase: 'Phase 4',
        },
        {
          icon: LayoutDashboard,
          title: 'Approved Campaign Tracking',
          description: 'Monitor verified campaign details, testnet donations, and fundraising progress.',
          phase: 'Phase 4 & 7',
        },
        {
          icon: Bell,
          title: 'Notifications',
          description: 'Receive updates on application reviews, approvals, info requests, and donations.',
          phase: 'Phase 4',
        },
      ]}
    />
  );
}

export function DonorPortalPage() {
  const {
    hasMetaMask,
    isConnected,
    isConnecting,
    isSwitchingNetwork,
    address,
    chainId,
    isOnSepolia,
    balanceFormatted,
    contractAddress,
    isContractConfigured,
    error,
    donationHistory,
    connect,
    disconnect,
    switchToSepolia,
    refreshBalance,
  } = useWallet();

  return (
    <div className="py-12 sm:py-16">
      <div className="container-site">
        <div className="flex flex-col justify-between gap-4 border-b border-beige pb-8 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">Donor Portal</p>
              <Badge tone="sage">No Account Required</Badge>
              <Badge tone={isContractConfigured ? 'forest' : 'gold'}>
                {isContractConfigured ? 'Contract Configured' : 'Contract Not Deployed'}
              </Badge>
            </div>
            <h1 className="section-heading mt-3">
              Support verified students with full transparency
            </h1>
            <p className="section-lead">
              Donors do not need a Give2Learn or Supabase account. Connect MetaMask on
              Ethereum Sepolia (chain ID {SEPOLIA_CHAIN_ID}) to inspect balances and
              contribute testnet ETH to approved campaigns.
            </p>
          </div>
          <Link to="/campaigns" className="btn-primary shrink-0">
            Explore Campaigns
          </Link>
        </div>

        {!isContractConfigured && (
          <NoticeBanner tone="gold" title="Smart Contract Deployment Pending" className="mt-6">
            The Give2Learn contract has not been deployed to Ethereum Sepolia yet (
            <code className="rounded bg-ivory px-1 text-xs">VITE_CONTRACT_ADDRESS</code> is
            not set in <code className="rounded bg-ivory px-1 text-xs">frontend/.env</code>).
            MetaMask wallet connection and network switching work right now, and real
            donations will unlock immediately after Sepolia deployment.
          </NoticeBanner>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-card border border-gold/60 bg-gold-soft px-4 py-3 text-sm text-charcoal"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Wallet & Network Cards */}
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <div className="surface-card p-6 md:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-sage text-forest">
                  <Wallet className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-serif text-lg font-semibold text-charcoal">
                    MetaMask Wallet
                  </h2>
                  <p className="text-xs text-charcoal-subtle">
                    Ethereum Sepolia testnet (no real money)
                  </p>
                </div>
              </div>
              <Badge tone={isConnected ? (isOnSepolia ? 'sage' : 'gold') : 'neutral'}>
                {isConnected
                  ? isOnSepolia
                    ? 'Connected · Sepolia'
                    : `Wrong Network (${chainId ?? '?'})`
                  : 'Not Connected'}
              </Badge>
            </div>

            {!hasMetaMask ? (
              <div className="mt-5 rounded-md border border-beige bg-ivory p-4 text-sm text-charcoal-muted">
                MetaMask was not detected in this browser.{' '}
                <a
                  href="https://metamask.io/download/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-forest underline"
                >
                  Install MetaMask
                </a>{' '}
                to connect your wallet and interact with Ethereum Sepolia.
              </div>
            ) : isConnected && address ? (
              <div className="mt-5 space-y-4">
                <div className="grid gap-4 rounded-md border border-beige bg-ivory p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-subtle">
                      Connected Address
                    </p>
                    <a
                      href={getEtherscanAddressUrl(address)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm font-medium text-forest hover:underline"
                    >
                      {formatShortAddress(address)}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-subtle">
                      Sepolia ETH Balance
                    </p>
                    <p className="mt-1 text-lg font-semibold text-charcoal">
                      {balanceFormatted !== null
                        ? `${balanceFormatted} Sepolia ETH`
                        : 'Switch to Sepolia to view'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {!isOnSepolia && (
                    <button
                      type="button"
                      onClick={() => void switchToSepolia()}
                      disabled={isSwitchingNetwork}
                      className="btn-gold"
                    >
                      {isSwitchingNetwork
                        ? 'Switching network…'
                        : 'Switch to Ethereum Sepolia'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void refreshBalance()}
                    disabled={!isOnSepolia}
                    className="btn-secondary"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Refresh Balance
                  </button>
                  <button type="button" onClick={disconnect} className="btn-ghost">
                    Disconnect Wallet
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void connect()}
                  disabled={isConnecting}
                  className="btn-primary"
                >
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                  {isConnecting ? 'Connecting MetaMask…' : 'Connect MetaMask'}
                </button>
                <span className="text-xs text-charcoal-subtle">
                  We never request private keys or seed phrases.
                </span>
              </div>
            )}
          </div>

          <div className="surface-card p-6">
            <h2 className="font-serif text-lg font-semibold text-charcoal">
              Contract Status
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-subtle">
                  Required Network
                </dt>
                <dd className="mt-0.5 font-medium text-charcoal">
                  Ethereum Sepolia ({SEPOLIA_CHAIN_ID})
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-subtle">
                  Contract Address
                </dt>
                <dd className="mt-0.5">
                  {contractAddress ? (
                    <a
                      href={getEtherscanAddressUrl(contractAddress)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-forest hover:underline"
                    >
                      {formatShortAddress(contractAddress)}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-xs text-charcoal-muted">
                      Not deployed yet
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-subtle">
                  Currency Policy
                </dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-charcoal-muted">
                  Campaign targets use <strong>ETB</strong> off-chain. Testnet donations
                  use <strong>Sepolia ETH</strong> with no invented conversion rate.
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Session Transaction History */}
        <div className="mt-10">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-semibold text-charcoal">
              Your Recent Testnet Transactions (This Session)
            </h2>
          </div>

          {donationHistory.length === 0 ? (
            <div className="mt-4 rounded-card border border-beige bg-ivory-soft p-8 text-center">
              <p className="text-sm text-charcoal-muted">
                No transactions submitted in this browser session yet. Real pending,
                confirmed, and failed donations will appear here with Sepolia Etherscan
                links once the smart contract is deployed.
              </p>
              <Link to="/transparency" className="btn-secondary mt-4">
                Open Transparency Ledger
              </Link>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-card border border-beige bg-ivory-soft">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-beige bg-ivory-deep/70 text-xs uppercase tracking-wider text-charcoal-subtle">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Campaign</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Transaction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige/70">
                  {donationHistory.map((tx) => (
                    <tr key={tx.txHash}>
                      <td className="px-4 py-3 font-medium text-charcoal">
                        {tx.campaignSlug ? (
                          <Link
                            to={`/campaigns/${tx.campaignSlug}`}
                            className="hover:text-forest hover:underline"
                          >
                            {tx.campaignTitle}
                          </Link>
                        ) : (
                          tx.campaignTitle
                        )}
                      </td>
                      <td className="px-4 py-3 text-charcoal">{tx.amountEth} Sepolia ETH</td>
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            tx.status === 'confirmed'
                              ? 'sage'
                              : tx.status === 'pending'
                                ? 'gold'
                                : 'neutral'
                          }
                        >
                          {tx.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <a
                          href={getEtherscanTxUrl(tx.txHash)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs text-forest hover:underline"
                        >
                          {formatShortAddress(tx.txHash)}
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminPortalPage() {
  return (
    <PortalShell
      eyebrow="Administrator Console"
      title="Verification, oversight, and audit controls"
      subtitle="Protected workspace enforcing strict separation between campaign verification and withdrawal authorization."
      badgeLabel="UI Shell — Phase 2"
      noticeText="This route will be strictly guarded by server-side JWT + database role authorization and PostgreSQL RLS starting in Phase 3, with full workflows added in Phase 5."
      primaryAction={{ label: 'Open Transparency Ledger', to: '/transparency' }}
      items={[
        {
          icon: ClipboardCheck,
          title: 'Application Review Queue',
          description: 'Inspect student submissions, view signed private documents, approve, reject, or request info.',
          phase: 'Phase 5',
        },
        {
          icon: Building2,
          title: 'University-Wide Campaigns',
          description: 'Create and oversee broader campus initiatives with documented recipient governance.',
          phase: 'Phase 5',
        },
        {
          icon: Wallet,
          title: 'Withdrawal Authorization',
          description: 'Separate treasury control from campaign verification, with on-chain event logging.',
          phase: 'Phase 6–7',
        },
        {
          icon: Users,
          title: 'User & Role Management',
          description: 'Manage platform accounts securely with full server-side permission checks.',
          phase: 'Phase 5',
        },
        {
          icon: ShieldAlert,
          title: 'Audit Logs & Reports',
          description: 'Review immutable administrative action logs and operational reports.',
          phase: 'Phase 5',
        },
      ]}
    />
  );
}
