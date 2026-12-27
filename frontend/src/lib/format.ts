export function formatEtb(amount: number): string {
  return `${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(amount)} ETB`;
}

export function formatShortAddress(address: string): string {
  if (address.length < 10) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft: 'Draft',
    pending_review: 'Pending Review',
    info_requested: 'Info Requested',
    approved: 'Approved',
    active: 'Active',
    completed: 'Completed',
    rejected: 'Rejected',
    suspended: 'Suspended',
  };
  return labels[status] ?? status;
}
