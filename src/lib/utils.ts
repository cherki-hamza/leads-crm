import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  NEW: { label: 'New', color: '#579bfc', bg: '#e8f4ff' },
  CONTACTED: { label: 'Contacted', color: '#a25ddc', bg: '#f0e3ff' },
  FOLLOW_UP: { label: 'Follow Up', color: '#fdab3d', bg: '#fff3e0' },
  QUOTATION_SENT: { label: 'Quotation Sent', color: '#e2445c', bg: '#fce4ec' },
  SITE_VISIT: { label: 'Site Visit', color: '#00c3cd', bg: '#e5f9fa' },
  NEGOTIATION: { label: 'Negotiation', color: '#ff642e', bg: '#fff0e8' },
  CONVERTED: { label: 'Converted', color: '#00c875', bg: '#e0f8ed' },
  LOST: { label: 'Lost', color: '#df2f4a', bg: '#fde8ec' },
};

export const LOST_REASONS: Record<string, string> = {
  price_too_high: 'Price Too High',
  no_response: 'No Response',
  competitor: 'Competitor',
  not_interested: 'Not Interested',
  other: 'Other',
};

export const SOURCES: Record<string, string> = {
  WEBSITE: 'Website',
  INSTAGRAM: 'Instagram',
  FACEBOOK_ADS: 'Facebook Ads',
  GOOGLE_ADS: 'Google Ads',
  REFERRAL: 'Referral',
  WALK_IN: 'Walk-in',
  PHONE: 'Phone',
  OTHER: 'Other',
};

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(date: string | Date) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatCurrency(amount: number | null | undefined) {
  if (!amount) return '-';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'AED',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getInitials(firstName: string, lastName: string) {
  return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
}
