import { Info } from 'lucide-react';
import type { ReactNode } from 'react';

interface NoticeBannerProps {
  title?: string;
  children: ReactNode;
  tone?: 'gold' | 'sage';
  className?: string;
}

export function NoticeBanner({
  title,
  children,
  tone = 'gold',
  className = '',
}: NoticeBannerProps) {
  const styles =
    tone === 'gold'
      ? 'border-gold/40 bg-gold-soft/75 text-charcoal'
      : 'border-sage-border bg-sage-soft text-forest-dark';

  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-card border px-4 py-3 text-sm leading-relaxed ${styles} ${className}`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
      <div>
        {title && <p className="font-semibold text-charcoal">{title}</p>}
        <div className={title ? 'mt-0.5 text-charcoal-muted' : 'text-charcoal-muted'}>
          {children}
        </div>
      </div>
    </div>
  );
}
