import { Link } from 'react-router-dom';
import { ArrowRight, Building2, ShieldCheck, User } from 'lucide-react';
import type { PreviewCampaign } from '../../types/campaign';
import { formatEtb } from '../../lib/format';
import { Badge } from '../ui/Badge';

interface CampaignCardProps {
  campaign: PreviewCampaign;
}

export function CampaignCard({ campaign }: CampaignCardProps) {
  const isUniversity = campaign.type === 'university';

  return (
    <article className="surface-card group flex h-full flex-col overflow-hidden hover:border-forest/35 hover:shadow-elevated">
      <div className="relative aspect-[3/2] w-full overflow-hidden bg-beige/40">
        <img
          src={campaign.imageUrl}
          alt={campaign.imageAlt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge tone={isUniversity ? 'forest' : 'sage'}>
            {isUniversity ? (
              <>
                <Building2 className="h-3 w-3" aria-hidden="true" />
                University-Wide
              </>
            ) : (
              <>
                <User className="h-3 w-3" aria-hidden="true" />
                Individual
              </>
            )}
          </Badge>
          {campaign.isDemoData && (
            <Badge tone="gold">Sample</Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-charcoal-subtle">
          <span className="font-medium text-forest">{campaign.categoryLabel}</span>
          {campaign.verifiedByAdmin && (
            <span className="inline-flex items-center gap-1 text-forest-dark">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified (Preview)
            </span>
          )}
        </div>

        <h3 className="mt-2 font-serif text-lg font-semibold leading-snug text-charcoal">
          <Link
            to={`/campaigns/${campaign.slug}`}
            className="hover:text-forest focus-visible:underline"
          >
            {campaign.title}
          </Link>
        </h3>

        <p className="mt-1 text-xs font-medium text-charcoal-subtle">
          {campaign.university}
        </p>

        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-charcoal-muted">
          {campaign.summary}
        </p>

        <div className="mt-auto pt-5">
          <div className="border-t border-beige pt-4">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-charcoal-subtle">
                  Target (ETB)
                </p>
                <p className="mt-0.5 text-sm font-semibold text-charcoal">
                  {formatEtb(campaign.targetEtb)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-wider text-charcoal-subtle">
                  Testnet Received
                </p>
                <p className="mt-0.5 text-sm font-semibold text-forest">
                  {campaign.sepoliaEthReceived} Sepolia ETH
                </p>
              </div>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-sage">
              <div
                className="h-full rounded-full bg-forest"
                style={{ width: '0%' }}
                aria-label="Testnet fundraising progress will populate after Sepolia contract deployment"
              />
            </div>

            <Link
              to={`/campaigns/${campaign.slug}`}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-forest transition-colors hover:text-forest-dark"
            >
              View campaign details
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
