import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, FileCheck2, ShieldCheck, Wallet } from 'lucide-react';
import { PREVIEW_CAMPAIGNS } from '../../data/previewCampaigns';
import {
  listPublicApprovedCampaigns,
  listPublicDonations,
  listPublicWithdrawals,
  mapCampaignRowToView,
} from '../../lib/services/publicService';
import type { PreviewCampaign } from '../../types/campaign';
import type { DonationRow, WithdrawalRow } from '../../types/database';
import { formatEthAmount } from '../../lib/blockchain/give2learnService';
import { getEtherscanAddressUrl, getEtherscanTxUrl } from '../../lib/blockchain/config';
import { formatEtb, formatShortAddress } from '../../lib/format';
import { Badge } from '../../components/ui/Badge';
import { NoticeBanner } from '../../components/ui/NoticeBanner';

export function TransparencyPage() {
  const [liveCampaigns, setLiveCampaigns] = useState<PreviewCampaign[]>([]);
  const [donations, setDonations] = useState<DonationRow[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    void Promise.all([
      listPublicApprovedCampaigns(),
      listPublicDonations(30),
      listPublicWithdrawals(30),
    ])
      .then(([camps, dons, wds]) => {
        if (!mounted) return;
        setLiveCampaigns(camps.map(mapCampaignRowToView));
        setDonations(dons);
        setWithdrawals(wds);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const usingPreview = !loading && liveCampaigns.length === 0;
  const campaigns = liveCampaigns.length > 0 ? liveCampaigns : PREVIEW_CAMPAIGNS;
  const individualCount = campaigns.filter((c) => c.type === 'individual').length;
  const universityCount = campaigns.filter((c) => c.type === 'university').length;

  const totalDonatedWei = donations.reduce((sum, d) => sum + BigInt(d.amount_wei || '0'), 0n);
  const totalWithdrawnWei = withdrawals.reduce((sum, w) => sum + BigInt(w.amount_wei || '0'), 0n);

  return (
    <div className="py-12 sm:py-16">
      <div className="container-site">
        <div className="max-w-3xl">
          <p className="eyebrow">Public Transparency Ledger</p>
          <h1 className="section-heading mt-3">
            Verifiable records, clearly separated by source of truth
          </h1>
          <p className="section-lead">
            Give2Learn distinguishes between administrator-verified off-chain records and
            blockchain-verified Sepolia ETH transactions. We never display fabricated
            transaction histories or invented impact totals.
          </p>
        </div>

        {usingPreview && (
          <NoticeBanner tone="gold" title="Awaiting Live Campaigns & Sepolia Deployment" className="mt-6">
            No live approved campaigns or indexed Sepolia transactions exist yet. Once the
            contract is deployed and <code>contracts/scripts/syncEvents.ts</code> runs, real
            on-chain totals and Etherscan links appear automatically below.
          </NoticeBanner>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="surface-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
              {usingPreview ? 'Sample' : 'Approved'} Individual Campaigns
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-charcoal">
              {individualCount}
            </p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
              {usingPreview ? 'Sample' : 'Approved'} University-Wide
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-charcoal">
              {universityCount}
            </p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
              Total Testnet Donations
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-forest">
              {formatEthAmount(totalDonatedWei, 4)} ETH
            </p>
            <p className="mt-1 text-xs text-charcoal-subtle">Indexed Sepolia events</p>
          </div>
          <div className="surface-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
              Total Withdrawals
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-forest">
              {formatEthAmount(totalWithdrawnWei, 4)} ETH
            </p>
            <p className="mt-1 text-xs text-charcoal-subtle">Indexed Sepolia events</p>
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="rounded-card border border-sage-border bg-sage-soft/55 p-6">
            <div className="flex items-center gap-2 text-forest-dark">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-serif text-lg font-semibold">
                Administrator-Verified Records (PostgreSQL)
              </h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
              Student enrollment verification, supporting documents (kept private), review
              decisions, and ETB fundraising goals.
            </p>
          </div>

          <div className="rounded-card border border-gold/40 bg-gold-soft/45 p-6">
            <div className="flex items-center gap-2 text-charcoal">
              <Wallet className="h-5 w-5 text-gold-dark" aria-hidden="true" />
              <h2 className="font-serif text-lg font-semibold">
                Blockchain-Verified Records (Ethereum Sepolia)
              </h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
              Donation amounts, authorized withdrawals, campaign balances, wallet addresses,
              and immutable transaction hashes linked to Sepolia Etherscan.
            </p>
          </div>
        </div>

        <div className="mt-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-charcoal">
                Campaign Balances
              </h2>
              <p className="mt-1 text-sm text-charcoal-muted">
                Targets are listed in ETB. On-chain balances populate from indexed Sepolia events.
              </p>
            </div>
            <a
              href="https://sepolia.etherscan.io"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline"
            >
              View Sepolia Etherscan
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-4 overflow-x-auto rounded-card border border-beige bg-ivory-soft">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-beige bg-ivory-deep/70 text-xs uppercase tracking-wider text-charcoal-subtle">
                <tr>
                  <th className="px-4 py-3 font-semibold">Campaign</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Verification</th>
                  <th className="px-4 py-3 text-right font-semibold">Target (ETB)</th>
                  <th className="px-4 py-3 text-right font-semibold">On-Chain Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige/70">
                {campaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-ivory/70">
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/campaigns/${c.slug}`}
                        className="font-medium text-charcoal hover:text-forest"
                      >
                        {c.title}
                      </Link>
                      <p className="text-xs text-charcoal-subtle">{c.university}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={c.type === 'university' ? 'forest' : 'sage'}>
                        {c.type === 'university' ? 'University-Wide' : 'Individual'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-forest-dark">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {c.isDemoData ? 'Preview Only' : 'Admin Verified'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-charcoal">
                      {formatEtb(c.targetEtb)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-charcoal-muted">
                      {c.sepoliaEthReceived} Sepolia ETH
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Indexed Donations Table */}
        <div className="mt-10">
          <h2 className="font-serif text-2xl font-semibold text-charcoal">
            Indexed Sepolia Donations ({donations.length})
          </h2>
          {donations.length === 0 ? (
            <div className="mt-4 rounded-card border border-beige bg-ivory-soft p-8 text-center text-sm text-charcoal-muted">
              No Sepolia donation events have been indexed yet.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-card border border-beige bg-ivory-soft">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-beige bg-ivory-deep/70 text-xs uppercase tracking-wider text-charcoal-subtle">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Donor Wallet</th>
                    <th className="px-4 py-3 text-right font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Block</th>
                    <th className="px-4 py-3 font-semibold">Transaction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige/70">
                  {donations.map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-3 font-mono text-xs">
                        <a
                          href={getEtherscanAddressUrl(d.donor_wallet)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-forest hover:underline"
                        >
                          {formatShortAddress(d.donor_wallet)}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-charcoal">
                        {formatEthAmount(BigInt(d.amount_wei || '0'), 4)} ETH
                      </td>
                      <td className="px-4 py-3 text-xs text-charcoal-subtle">
                        #{d.block_number}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        <a
                          href={getEtherscanTxUrl(d.tx_hash)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-forest hover:underline"
                        >
                          {formatShortAddress(d.tx_hash)}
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

        {/* Indexed Withdrawals Table */}
        <div className="mt-10">
          <h2 className="font-serif text-2xl font-semibold text-charcoal">
            Indexed Sepolia Withdrawals ({withdrawals.length})
          </h2>
          {withdrawals.length === 0 ? (
            <div className="mt-4 rounded-card border border-beige bg-ivory-soft p-8 text-center text-sm text-charcoal-muted">
              No Sepolia withdrawal events have been indexed yet.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-card border border-beige bg-ivory-soft">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-beige bg-ivory-deep/70 text-xs uppercase tracking-wider text-charcoal-subtle">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Recipient Wallet</th>
                    <th className="px-4 py-3 text-right font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Block</th>
                    <th className="px-4 py-3 font-semibold">Transaction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige/70">
                  {withdrawals.map((w) => (
                    <tr key={w.id}>
                      <td className="px-4 py-3 font-mono text-xs">
                        <a
                          href={getEtherscanAddressUrl(w.recipient_wallet)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-forest hover:underline"
                        >
                          {formatShortAddress(w.recipient_wallet)}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-charcoal">
                        {formatEthAmount(BigInt(w.amount_wei || '0'), 4)} ETH
                      </td>
                      <td className="px-4 py-3 text-xs text-charcoal-subtle">
                        #{w.block_number}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        <a
                          href={getEtherscanTxUrl(w.tx_hash)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-forest hover:underline"
                        >
                          {formatShortAddress(w.tx_hash)}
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
