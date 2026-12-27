import type { ReactNode } from 'react';

type BadgeTone = 'sage' | 'gold' | 'forest' | 'beige' | 'neutral';

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  sage: 'bg-sage text-forest-dark border-sage-border',
  gold: 'bg-gold-soft text-charcoal border-gold/40',
  forest: 'bg-forest text-ivory-soft border-forest',
  beige: 'bg-beige/70 text-charcoal border-beige-muted',
  neutral: 'bg-ivory-deep text-charcoal-muted border-beige',
};

export function Badge({ children, tone = 'sage', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
