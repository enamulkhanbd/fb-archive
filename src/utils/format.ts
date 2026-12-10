export function formatFullDate(timestampSec: number): string {
  if (!timestampSec || timestampSec <= 1) return 'Unknown date';
  return new Date(timestampSec * 1000).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatShortDate(timestampSec: number): string {
  if (!timestampSec || timestampSec <= 1) return 'Unknown date';
  return new Date(timestampSec * 1000).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateMs(timestampMs: number): string {
  if (!timestampMs) return '';
  return new Date(timestampMs).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(timestampSec: number): string {
  if (!timestampSec || timestampSec <= 1) return '';
  const diff = Math.floor(Date.now() / 1000 - timestampSec);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d`;
  if (diff < 31536000) return `${Math.floor(diff / 2592000)}mo`;
  return `${Math.floor(diff / 31536000)}y`;
}

export function formatMonthName(monthNum: number): string {
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return names[monthNum - 1] || '';
}

export function getInitials(name: string): string {
  const parts = (name || '?').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #3B82F6 0%, #4F46E5 100%)',
  'linear-gradient(135deg, #10B981 0%, #0D9488 100%)',
  'linear-gradient(135deg, #8B5CF6 0%, #9333EA 100%)',
  'linear-gradient(135deg, #F43F5E 0%, #DB2777 100%)',
  'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)',
  'linear-gradient(135deg, #06B6D4 0%, #0284C7 100%)',
  'linear-gradient(135deg, #D946EF 0%, #7C3AED 100%)',
];

export function getAvatarGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < (name || '').length; i++) {
    hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0;
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

export function formatCount(n: number): string {
  return new Intl.NumberFormat('en-US').format(n || 0);
}
