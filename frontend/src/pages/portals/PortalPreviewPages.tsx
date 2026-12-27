import { Link } from 'react-router-dom';
import {
  Bell,
  Building2,
  ClipboardCheck,
  FileText,
  History,
  LayoutDashboard,
  Lock,
  ShieldAlert,
  Users,
  Wallet,
} from 'lucide-react';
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
  return (
    <PortalShell
      eyebrow="Donor Portal"
      title="Support verified students with full transparency"
      subtitle="Connect MetaMask on Ethereum Sepolia to contribute and inspect every transaction."
      badgeLabel="UI Shell — Phase 2"
      noticeText="Wallet connection, Sepolia ETH donation flows, pending/success/failed states, and Etherscan links will be implemented in Phase 6–7 once the smart contract is deployed."
      primaryAction={{ label: 'Explore Campaigns', to: '/campaigns' }}
      items={[
        {
          icon: Wallet,
          title: 'MetaMask (Sepolia Testnet)',
          description: 'Connect your wallet on Ethereum Sepolia and verify network status before donating.',
          phase: 'Phase 7',
        },
        {
          icon: History,
          title: 'Donation History',
          description: 'Review pending, confirmed, and failed transactions with direct Sepolia Etherscan links.',
          phase: 'Phase 7',
        },
        {
          icon: LayoutDashboard,
          title: 'Campaign Financial Activity',
          description: 'Inspect indexed donations, balances, and authorized withdrawals per campaign.',
          phase: 'Phase 7–8',
        },
      ]}
    />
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
