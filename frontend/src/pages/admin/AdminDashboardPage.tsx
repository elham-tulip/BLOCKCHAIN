import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWallet } from '../../context/WalletContext';
import { CATEGORY_LABELS, type CampaignCategory } from '../../types/campaign';
import type {
  AuditLogRow,
  CampaignDocumentRow,
  CampaignRow,
  StudentApplicationRow,
} from '../../types/database';
import {
  createUniversityWideCampaign,
  getAdminDocumentSignedUrl,
  linkCampaignOnChain,
  listAllApplications,
  listAllCampaignsForAdmin,
  listAllDocuments,
  listAuditLogs,
  reviewStudentApplication,
} from '../../lib/services/adminService';
import {
  createCampaignOnChain,
  detectMetaMaskProvider,
  formatEthAmount,
  parseBlockchainError,
  verifyCampaignOnChain,
} from '../../lib/blockchain/give2learnService';
import {
  getEtherscanTxUrl,
  isValidEthereumAddress,
} from '../../lib/blockchain/config';
import { formatEtb, formatShortAddress, getStatusLabel } from '../../lib/format';
import { Badge } from '../../components/ui/Badge';
import { NoticeBanner } from '../../components/ui/NoticeBanner';

type AdminTab = 'applications' | 'campaigns' | 'university' | 'audit';

export function AdminDashboardPage() {
  const { profile } = useAuth();
  const {
    isConnected,
    isOnSepolia,
    isContractConfigured,
    contractAddress,
    connect,
    switchToSepolia,
  } = useWallet();

  const [activeTab, setActiveTab] = useState<AdminTab>('applications');
  const [applications, setApplications] = useState<StudentApplicationRow[]>([]);
  const [documents, setDocuments] = useState<CampaignDocumentRow[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [feedbackByApp, setFeedbackByApp] = useState<Record<string, string>>({});
  const [recipientByCampaign, setRecipientByCampaign] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // University-wide campaign form
  const [uniTitle, setUniTitle] = useState('');
  const [uniCategory, setUniCategory] = useState<CampaignCategory>('food_necessities');
  const [uniName, setUniName] = useState('');
  const [uniTarget, setUniTarget] = useState('');
  const [uniWallet, setUniWallet] = useState('');
  const [uniSummary, setUniSummary] = useState('');
  const [uniStory, setUniStory] = useState('');
  const [uniGovernance, setUniGovernance] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [apps, docs, camps, logs] = await Promise.all([
        listAllApplications(),
        listAllDocuments(),
        listAllCampaignsForAdmin(),
        listAuditLogs(),
      ]);
      setApplications(apps);
      setDocuments(docs);
      setCampaigns(camps);
      setAuditLogs(logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleOpenDoc = async (doc: CampaignDocumentRow) => {
    setError(null);
    try {
      const url = await getAdminDocumentSignedUrl(doc.storage_path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open signed document URL.');
    }
  };

  const handleReview = async (
    application: StudentApplicationRow,
    decision: 'approved' | 'rejected' | 'info_requested',
  ) => {
    if (!profile) return;
    setError(null);
    setSuccess(null);
    setBusyId(application.id);
    try {
      await reviewStudentApplication({
        adminId: profile.id,
        application,
        decision,
        feedback: feedbackByApp[application.id] ?? '',
      });
      setSuccess(`Application "${application.title}" marked as ${getStatusLabel(decision)}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save review decision.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateUniCampaign = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setError(null);
    setSuccess(null);

    if (uniWallet.trim() && !isValidEthereumAddress(uniWallet.trim())) {
      setError('Enter a valid Ethereum recipient wallet address (0x...).');
      return;
    }

    const parsedTarget = Number(uniTarget);
    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      setError('Enter a valid ETB target amount.');
      return;
    }

    setBusyId('uni-create');
    try {
      await createUniversityWideCampaign({
        adminId: profile.id,
        title: uniTitle,
        category: uniCategory,
        university: uniName,
        summary: uniSummary,
        story: uniStory,
        targetEtb: parsedTarget,
        recipientWallet: uniWallet,
        recipientGovernanceNote: uniGovernance,
      });
      setSuccess('University-wide campaign created and verified off-chain.');
      setUniTitle('');
      setUniName('');
      setUniTarget('');
      setUniWallet('');
      setUniSummary('');
      setUniStory('');
      setUniGovernance('');
      setActiveTab('campaigns');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create university campaign.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePublishOnChain = async (camp: CampaignRow) => {
    if (!profile) return;
    setError(null);
    setSuccess(null);

    const recipient = (recipientByCampaign[camp.id] ?? camp.recipient_wallet ?? '').trim();
    if (!isValidEthereumAddress(recipient)) {
      setError('Enter a valid Ethereum recipient wallet address (0x...) before publishing on-chain.');
      return;
    }

    const provider = detectMetaMaskProvider();
    if (!provider || !isConnected) {
      setError('Connect your VERIFIER_ROLE MetaMask wallet first.');
      return;
    }
    if (!isOnSepolia) {
      setError('Switch MetaMask to Ethereum Sepolia first.');
      return;
    }
    if (!isContractConfigured || !contractAddress) {
      setError('Deploy the contract and set VITE_CONTRACT_ADDRESS in frontend/.env first.');
      return;
    }

    setBusyId(camp.id);
    try {
      const created = await createCampaignOnChain(
        provider,
        {
          supabaseCampaignId: camp.id,
          campaignType: camp.campaign_type,
          recipientWallet: recipient,
        },
        contractAddress,
      );
      const verified = await verifyCampaignOnChain(
        provider,
        created.onchainCampaignId,
        contractAddress,
      );
      await linkCampaignOnChain({
        adminId: profile.id,
        campaignId: camp.id,
        onchainCampaignId: created.onchainCampaignId,
        recipientWallet: recipient,
        txHash: verified.txHash,
      });
      setSuccess(
        `Campaign published & verified on Sepolia as #${created.onchainCampaignId}!`,
      );
      await loadData();
    } catch (err) {
      setError(parseBlockchainError(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="py-10 sm:py-14">
      <div className="container-site">
        <div className="flex flex-col justify-between gap-4 border-b border-beige pb-6 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">Administrator Console</p>
              <Badge tone="forest">
                Verify: {profile?.can_verify_campaigns ? 'Enabled' : 'Disabled'}
              </Badge>
              <Badge tone="gold">
                Withdraw: {profile?.can_authorize_withdrawals ? 'Enabled' : 'Disabled'}
              </Badge>
            </div>
            <h1 className="section-heading mt-2">
              Verification, campaigns &amp; audit oversight
            </h1>
            <p className="mt-1.5 text-sm text-charcoal-muted">
              Campaign verification and fund withdrawal authorization remain strictly
              separate controls in both PostgreSQL RLS and <code>Give2Learn.sol</code>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!isConnected ? (
              <button type="button" onClick={() => void connect()} className="btn-secondary">
                <Wallet className="h-4 w-4" aria-hidden="true" />
                Connect Admin Wallet
              </button>
            ) : !isOnSepolia ? (
              <button type="button" onClick={() => void switchToSepolia()} className="btn-gold">
                Switch to Sepolia
              </button>
            ) : (
              <Badge tone="sage">Sepolia Wallet Connected</Badge>
            )}
            <Link to="/transparency" className="btn-primary">
              Transparency Ledger
            </Link>
          </div>
        </div>

        {!profile?.can_verify_campaigns && (
          <NoticeBanner tone="gold" title="Verification Flag Disabled" className="mt-6">
            Your admin profile has <code>can_verify_campaigns = false</code>. Enable it via{' '}
            <code>supabase/sql/promote_admin.sql</code> in Supabase SQL Editor to approve
            applications.
          </NoticeBanner>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-md border border-gold/60 bg-gold-soft px-4 py-3 text-sm text-charcoal"
          >
            {error}
          </div>
        )}

        {success && (
          <div className="mt-5 flex items-center gap-2 rounded-md border border-sage-border bg-sage-soft px-4 py-3 text-sm text-forest-dark">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="mt-7 flex flex-wrap gap-2 border-b border-beige pb-3">
          {(
            [
              { id: 'applications', label: `Applications (${applications.length})`, icon: ClipboardCheck },
              { id: 'campaigns', label: `Campaigns (${campaigns.length})`, icon: Wallet },
              { id: 'university', label: 'New University-Wide', icon: Building2 },
              { id: 'audit', label: `Audit Logs (${auditLogs.length})`, icon: ShieldAlert },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                activeTab === id
                  ? 'bg-forest text-ivory-soft'
                  : 'border border-beige bg-ivory-soft text-charcoal-muted hover:text-forest'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {loading ? (
          <p className="mt-8 text-sm text-charcoal-muted">Loading administrative records…</p>
        ) : activeTab === 'applications' ? (
          <div className="mt-6 space-y-4">
            {applications.length === 0 ? (
              <div className="surface-card p-8 text-center text-sm text-charcoal-muted">
                No student applications submitted yet.
              </div>
            ) : (
              applications.map((app) => {
                const appDocs = documents.filter((d) => d.application_id === app.id);
                return (
                  <div key={app.id} className="surface-card p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-charcoal">
                          {app.title}
                        </h2>
                        <p className="mt-0.5 text-xs text-charcoal-subtle">
                          {CATEGORY_LABELS[app.category]} · {app.university} · Target:{' '}
                          <strong className="text-charcoal">{formatEtb(app.target_etb)}</strong>
                        </p>
                      </div>
                      <Badge tone={app.status === 'approved' ? 'sage' : app.status === 'info_requested' ? 'gold' : 'neutral'}>
                        {getStatusLabel(app.status)}
                      </Badge>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
                      {app.circumstances}
                    </p>

                    {appDocs.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {appDocs.map((doc) => (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => void handleOpenDoc(doc)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-sage-border bg-sage-soft px-3 py-1.5 text-xs font-medium text-forest-dark hover:bg-sage"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            {doc.original_filename}
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="mt-4 grid gap-3 border-t border-beige pt-4 md:grid-cols-12 md:items-end">
                      <div className="md:col-span-7">
                        <label
                          htmlFor={`fb-${app.id}`}
                          className="block text-xs font-semibold uppercase tracking-wider text-charcoal-subtle"
                        >
                          Review Notes / Feedback
                        </label>
                        <input
                          id={`fb-${app.id}`}
                          type="text"
                          value={feedbackByApp[app.id] ?? app.admin_feedback ?? ''}
                          onChange={(e) =>
                            setFeedbackByApp((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          placeholder="Add verification note or request missing documents..."
                          className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2 md:col-span-5 md:justify-end">
                        <button
                          type="button"
                          disabled={busyId === app.id || !profile?.can_verify_campaigns}
                          onClick={() => void handleReview(app, 'approved')}
                          className="btn-primary px-3.5 py-2 text-xs"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busyId === app.id || !profile?.can_verify_campaigns}
                          onClick={() => void handleReview(app, 'info_requested')}
                          className="btn-gold px-3.5 py-2 text-xs"
                        >
                          Request Info
                        </button>
                        <button
                          type="button"
                          disabled={busyId === app.id || !profile?.can_verify_campaigns}
                          onClick={() => void handleReview(app, 'rejected')}
                          className="btn-secondary px-3.5 py-2 text-xs"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : activeTab === 'campaigns' ? (
          <div className="mt-6 space-y-4">
            {campaigns.length === 0 ? (
              <div className="surface-card p-8 text-center text-sm text-charcoal-muted">
                No campaigns created yet. Approve a student application or create a
                university-wide initiative.
              </div>
            ) : (
              campaigns.map((camp) => (
                <div key={camp.id} className="surface-card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/campaigns/${camp.slug}`}
                          className="font-serif text-xl font-semibold text-charcoal hover:text-forest"
                        >
                          {camp.title}
                        </Link>
                        <Badge tone={camp.campaign_type === 'university' ? 'forest' : 'sage'}>
                          {camp.campaign_type === 'university' ? 'University-Wide' : 'Individual'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-charcoal-subtle">
                        {camp.university} · Target: {formatEtb(Number(camp.target_etb))} ·
                        On-chain received:{' '}
                        {formatEthAmount(BigInt(camp.total_donated_wei || '0'), 4)} Sepolia ETH
                      </p>
                    </div>
                    <Badge tone={camp.onchain_campaign_id ? 'forest' : 'gold'}>
                      {camp.onchain_campaign_id
                        ? `On-Chain #${camp.onchain_campaign_id}`
                        : 'Off-Chain Only'}
                    </Badge>
                  </div>

                  {!camp.onchain_campaign_id && (
                    <div className="mt-4 grid gap-3 border-t border-beige pt-4 md:grid-cols-12 md:items-end">
                      <div className="md:col-span-8">
                        <label
                          htmlFor={`wallet-${camp.id}`}
                          className="block text-xs font-semibold uppercase tracking-wider text-charcoal-subtle"
                        >
                          Designated Recipient Wallet (Sepolia)
                        </label>
                        <input
                          id={`wallet-${camp.id}`}
                          type="text"
                          value={recipientByCampaign[camp.id] ?? camp.recipient_wallet ?? ''}
                          onChange={(e) =>
                            setRecipientByCampaign((prev) => ({
                              ...prev,
                              [camp.id]: e.target.value,
                            }))
                          }
                          placeholder="0x..."
                          className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 font-mono text-xs text-charcoal focus:border-forest focus:outline-none"
                        />
                      </div>
                      <div className="md:col-span-4">
                        <button
                          type="button"
                          disabled={
                            busyId === camp.id ||
                            !isContractConfigured ||
                            !profile?.can_verify_campaigns
                          }
                          onClick={() => void handlePublishOnChain(camp)}
                          className="btn-primary w-full text-xs"
                        >
                          {busyId === camp.id
                            ? 'Confirming on Sepolia…'
                            : isContractConfigured
                              ? 'Create & Verify On-Chain'
                              : 'Contract Not Deployed'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        ) : activeTab === 'university' ? (
          <form onSubmit={(e) => void handleCreateUniCampaign(e)} className="surface-card mt-6 max-w-2xl space-y-4 p-6">
            <h2 className="font-serif text-xl font-semibold text-charcoal">
              Create University-Wide Campaign
            </h2>
            <p className="text-sm text-charcoal-muted">
              Every university-wide campaign requires a clear governance description explaining
              who manages funds and how students benefit.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-charcoal">Title</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={uniTitle}
                  onChange={(e) => setUniTitle(e.target.value)}
                  className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-charcoal">University</label>
                <input
                  type="text"
                  required
                  value={uniName}
                  onChange={(e) => setUniName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-charcoal">Category</label>
                <select
                  value={uniCategory}
                  onChange={(e) => setUniCategory(e.target.value as CampaignCategory)}
                  className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm focus:border-forest focus:outline-none"
                >
                  {(Object.keys(CATEGORY_LABELS) as CampaignCategory[]).map((key) => (
                    <option key={key} value={key}>
                      {CATEGORY_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-charcoal">Target (ETB)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={uniTarget}
                  onChange={(e) => setUniTarget(e.target.value)}
                  className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal">
                Authorized Recipient Wallet (optional until on-chain publish)
              </label>
              <input
                type="text"
                value={uniWallet}
                onChange={(e) => setUniWallet(e.target.value)}
                placeholder="0x..."
                className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 font-mono text-xs focus:border-forest focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal">Short summary</label>
              <input
                type="text"
                required
                value={uniSummary}
                onChange={(e) => setUniSummary(e.target.value)}
                className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm focus:border-forest focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal">Full description</label>
              <textarea
                rows={3}
                required
                value={uniStory}
                onChange={(e) => setUniStory(e.target.value)}
                className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm focus:border-forest focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal">
                Fund-management &amp; recipient governance process
              </label>
              <textarea
                rows={2}
                required
                minLength={10}
                value={uniGovernance}
                onChange={(e) => setUniGovernance(e.target.value)}
                placeholder="Document who holds the authorized wallet and how disbursements are audited."
                className="mt-1 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm focus:border-forest focus:outline-none"
              />
            </div>
            <button type="submit" disabled={busyId === 'uni-create'} className="btn-primary">
              {busyId === 'uni-create' ? 'Publishing…' : 'Create University-Wide Campaign'}
            </button>
          </form>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-card border border-beige bg-ivory-soft">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-beige bg-ivory-deep/70 text-xs uppercase tracking-wider text-charcoal-subtle">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Entity</th>
                  <th className="px-4 py-3 font-semibold">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige/70">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-charcoal-muted">
                      No audit logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-3 text-xs text-charcoal-subtle">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-medium text-charcoal">{log.action}</td>
                      <td className="px-4 py-3 text-xs text-charcoal-muted">
                        {log.entity_type} {log.entity_id ? `(${formatShortAddress(log.entity_id)})` : ''}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-charcoal-subtle">
                        {typeof log.metadata?.tx_hash === 'string' ? (
                          <a
                            href={getEtherscanTxUrl(log.metadata.tx_hash)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-forest hover:underline"
                          >
                            tx {formatShortAddress(log.metadata.tx_hash)}
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          JSON.stringify(log.metadata)
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
