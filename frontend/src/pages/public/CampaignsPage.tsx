import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { PREVIEW_CAMPAIGNS } from '../../data/previewCampaigns';
import {
  listPublicApprovedCampaigns,
  mapCampaignRowToView,
} from '../../lib/services/publicService';
import {
  CATEGORY_LABELS,
  type CampaignCategory,
  type CampaignType,
  type PreviewCampaign,
} from '../../types/campaign';
import { CampaignCard } from '../../components/campaigns/CampaignCard';
import { NoticeBanner } from '../../components/ui/NoticeBanner';

export function CampaignsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialType = (searchParams.get('type') as CampaignType | 'all') || 'all';

  const [liveCampaigns, setLiveCampaigns] = useState<PreviewCampaign[]>([]);
  const [loadingLive, setLoadingLive] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<CampaignType | 'all'>(
    initialType === 'individual' || initialType === 'university' ? initialType : 'all',
  );
  const [selectedCategory, setSelectedCategory] = useState<CampaignCategory | 'all'>('all');

  useEffect(() => {
    let mounted = true;
    void listPublicApprovedCampaigns()
      .then((rows) => {
        if (!mounted) return;
        setLiveCampaigns(rows.map(mapCampaignRowToView));
      })
      .finally(() => {
        if (mounted) setLoadingLive(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const usingPreviewFallback = !loadingLive && liveCampaigns.length === 0;
  const sourceCampaigns = liveCampaigns.length > 0 ? liveCampaigns : PREVIEW_CAMPAIGNS;

  const handleTypeChange = (type: CampaignType | 'all') => {
    setSelectedType(type);
    if (type === 'all') {
      searchParams.delete('type');
    } else {
      searchParams.set('type', type);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filteredCampaigns = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sourceCampaigns.filter((campaign) => {
      if (selectedType !== 'all' && campaign.type !== selectedType) return false;
      if (selectedCategory !== 'all' && campaign.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        campaign.title.toLowerCase().includes(q) ||
        campaign.university.toLowerCase().includes(q) ||
        campaign.categoryLabel.toLowerCase().includes(q) ||
        campaign.summary.toLowerCase().includes(q)
      );
    });
  }, [sourceCampaigns, query, selectedType, selectedCategory]);

  const hasActiveFilters = query !== '' || selectedType !== 'all' || selectedCategory !== 'all';

  const clearFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    handleTypeChange('all');
  };

  return (
    <div className="py-12 sm:py-16">
      <div className="container-site">
        <div className="max-w-2xl">
          <p className="eyebrow">Approved Campaigns</p>
          <h1 className="section-heading mt-3">Explore student &amp; university campaigns</h1>
          <p className="section-lead">
            Public visitors can browse all approved campaigns without creating an account.
            Search by university, title, or support category.
          </p>
        </div>

        {usingPreviewFallback && (
          <NoticeBanner tone="gold" title="Showing Illustrative Preview Records" className="mt-6">
            No approved campaigns have been published in Supabase yet. Once an administrator
            approves a student application or creates a university-wide campaign, live
            campaigns will automatically replace these sample cards.
          </NoticeBanner>
        )}

        <div className="mt-8 rounded-card border border-beige bg-ivory-soft p-4 sm:p-5">
          <div className="grid gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <label htmlFor="campaign-search" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
                Search
              </label>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-subtle"
                  aria-hidden="true"
                />
                <input
                  id="campaign-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="University, textbook, meal support..."
                  className="w-full rounded-md border border-beige bg-ivory py-2 pl-9 pr-3 text-sm text-charcoal placeholder:text-charcoal-subtle focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="campaign-type" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
                Campaign Type
              </label>
              <select
                id="campaign-type"
                value={selectedType}
                onChange={(e) => handleTypeChange(e.target.value as CampaignType | 'all')}
                className="mt-1.5 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none"
              >
                <option value="all">All Types</option>
                <option value="individual">Individual Student</option>
                <option value="university">University-Wide</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="campaign-category" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-subtle">
                Category
              </label>
              <select
                id="campaign-category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as CampaignCategory | 'all')}
                className="mt-1.5 w-full rounded-md border border-beige bg-ivory px-3 py-2 text-sm text-charcoal focus:border-forest focus:outline-none"
              >
                <option value="all">All Categories</option>
                {(Object.keys(CATEGORY_LABELS) as CampaignCategory[]).map((key) => (
                  <option key={key} value={key}>
                    {CATEGORY_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-1">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn-secondary w-full px-3 py-2"
                  title="Clear all filters"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span className="md:sr-only">Reset</span>
                </button>
              ) : (
                <div className="hidden h-[38px] items-center justify-center rounded-md border border-beige/60 text-charcoal-subtle md:flex">
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-beige/70 pt-3 text-xs text-charcoal-subtle">
            <span>
              Showing <strong className="text-charcoal">{filteredCampaigns.length}</strong> of{' '}
              {sourceCampaigns.length} {usingPreviewFallback ? 'sample' : 'approved'} campaigns
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="font-medium text-forest hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {loadingLive ? (
          <p className="mt-8 text-sm text-charcoal-muted">Loading approved campaigns…</p>
        ) : filteredCampaigns.length > 0 ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCampaigns.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-card border border-beige bg-ivory-soft p-10 text-center">
            <p className="font-serif text-xl font-semibold text-charcoal">
              No matching campaigns found
            </p>
            <p className="mt-2 text-sm text-charcoal-muted">
              Try clearing your search term or selecting a broader category.
            </p>
            <button type="button" onClick={clearFilters} className="btn-primary mt-5">
              Show All Campaigns
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
