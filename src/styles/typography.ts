/**
 * DHRUVA Design Tokens & Typography Scale
 * AICTE Security Deposit & FDR Portal (SIH26265)
 * 
 * Strict WCAG 2.1 AA / GIGW 3.0 Compliance:
 * - Body text minimum 14px (default 15-16px)
 * - Contrast ratios >= 4.5:1 for body, >= 3:1 for large text
 * - Spacing scale multiples of 4px: 4, 8, 12, 16, 24, 32, 48
 * - Tabular numbers for amounts and statistics
 */

export const PALETTE = {
  primary: '#1F497D',
  primaryHover: '#16365C',
  accent: '#E87A2E',
  accentHover: '#C6621B',
  surface: '#FFFFFF',
  subtleSurface: '#EEF3F9',
  surfaceBorder: '#D2DFEE',
  text: '#262626',
  mutedText: '#595959',
  border: '#D9E2EC',
  // Status tokens with WCAG AA compliance (all >= 4.5:1)
  success: {
    bg: '#EAF7EE',
    text: '#0E5A26',
    border: '#B6E2C2',
  },
  warning: {
    bg: '#FFF8E6',
    text: '#7A4D05',
    border: '#F9DC96',
  },
  error: {
    bg: '#FDF0F0',
    text: '#8B1E1E',
    border: '#F5BEBE',
  },
  info: {
    bg: '#EDF5FD',
    text: '#124B88',
    border: '#BBD8F6',
  },
} as const;

export const SPACING = {
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  6: '24px',
  8: '32px',
  12: '48px',
} as const;

export const TYPE_SCALE = {
  pageTitle: 'text-[28px] sm:text-[32px] font-bold leading-[1.2] tracking-tight font-serif text-[#262626]',
  sectionHeading: 'text-[20px] sm:text-[22px] font-semibold leading-[1.3] text-[#262626]',
  cardTitle: 'text-[16px] font-semibold leading-[1.4] text-[#262626]',
  body: 'text-[15px] sm:text-[16px] font-normal leading-[1.6] text-[#262626]',
  bodySmall: 'text-[14px] font-normal leading-[1.5] text-[#262626]',
  label: 'text-[13px] font-semibold tracking-[0.04em] text-[#595959]',
  caption: 'text-[13px] font-normal text-[#595959]',
} as const;

/**
 * Utility to convert raw snake_case database or code tokens into clean human-readable text.
 * Never leaves raw '_' in user-facing text.
 */
export function formatHumanReadable(str: string | undefined | null): string {
  if (!str) return '';
  return String(str)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

