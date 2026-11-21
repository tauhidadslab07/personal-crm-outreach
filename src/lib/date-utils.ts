import { CadenceStageNumber } from '@/types/crm';

/**
 * Cadence interval days after sending current stage (5-Stage Formula):
 * Email 1: Day 1 (মূল ইমেইল/মেসেজ)             -> Next is FU 1 in +3 days (Day 4)
 * Email 2 (Follow-up 1): Day 4 (৩ দিন পর)      -> Next is FU 2 in +4 days (Day 8)
 * Email 3 (Follow-up 2): Day 8 (৪ দিন পর)      -> Next is FU 3 in +5 days (Day 13)
 * Email 4 (Follow-up 3): Day 13 (৫ দিন পর)     -> Next is FU 4 in +6 days (Day 19 - Break-up Email)
 * Email 5 (Follow-up 4): Day 19 (৬ দিন পর)     -> Break-up Email / Terminal
 */
export const CADENCE_INTERVAL_DAYS: Record<CadenceStageNumber, number> = {
  0: 3, // Email 2 (Follow-up 1) in +3 days (Day 4)
  1: 4, // Email 3 (Follow-up 2) in +4 days (Day 8)
  2: 5, // Email 4 (Follow-up 3) in +5 days (Day 13)
  3: 6, // Email 5 (Follow-up 4 - Breakup) in +6 days (Day 19)
  4: 7, // Follow-up 5 (Optional) in +7 days (Day 26)
  5: 0, // Terminal
};

export const STAGE_TITLES: Record<CadenceStageNumber, string> = {
  0: 'Email 1: Day 1 (মূল ইমেইল)',
  1: 'Email 2: Day 4 (Follow-up 1)',
  2: 'Email 3: Day 8 (Follow-up 2)',
  3: 'Email 4: Day 13 (Follow-up 3)',
  4: 'Email 5: Day 19 (Break-up Email)',
  5: 'Follow-up 5 (Completed)',
};

const STABLE_DEFAULT_DATE = '2026-10-13';

/**
 * Format Date as YYYY-MM-DD in local time
 */
export function formatDateISO(date?: Date): string {
  if (!date) {
    if (typeof window === 'undefined') {
      return STABLE_DEFAULT_DATE;
    }
    date = new Date();
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Get Today's date string YYYY-MM-DD
 */
export function getTodayISO(): string {
  if (typeof window === 'undefined') {
    return STABLE_DEFAULT_DATE;
  }
  return formatDateISO(new Date());
}

/**
 * Add days to a given YYYY-MM-DD string or Date
 */
export function addDays(baseDate: string | Date, days: number): string {
  const date = typeof baseDate === 'string' ? new Date(baseDate + 'T00:00:00') : new Date(baseDate);
  date.setDate(date.getDate() + days);
  return formatDateISO(date);
}

/**
 * Calculates days difference: (targetDate - today)
 * If negative, it is overdue by Math.abs(diff) days.
 */
export function getDaysDifferenceFromToday(dateString: string): number {
  const todayStr = getTodayISO();
  const target = new Date(dateString + 'T00:00:00').getTime();
  const today = new Date(todayStr + 'T00:00:00').getTime();
  const diffTime = target - today;
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Check if a date is strictly before today
 */
export function isOverdue(dateString: string): boolean {
  return getDaysDifferenceFromToday(dateString) < 0;
}

/**
 * Check if a date is today
 */
export function isToday(dateString: string): boolean {
  return getDaysDifferenceFromToday(dateString) === 0;
}

/**
 * Human friendly date label:
 * "Overdue (3 days late)", "Today", "Tomorrow", "In 4 days"
 */
export function getFriendlyDateLabel(dateString: string): { label: string; isOverdue: boolean; daysDiff: number } {
  const diff = getDaysDifferenceFromToday(dateString);
  if (diff < 0) {
    const daysLate = Math.abs(diff);
    return {
      label: `Overdue (${daysLate} ${daysLate === 1 ? 'day' : 'days'} late)`,
      isOverdue: true,
      daysDiff: diff,
    };
  }
  if (diff === 0) {
    return { label: 'Today', isOverdue: false, daysDiff: 0 };
  }
  if (diff === 1) {
    return { label: 'Tomorrow', isOverdue: false, daysDiff: 1 };
  }
  return { label: `In ${diff} days`, isOverdue: false, daysDiff: diff };
}

/**
 * Format time e.g. "14:30" to "2:30 PM"
 */
export function formatTime12h(time24: string): string {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  if (isNaN(h)) return time24;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${ampm}`;
}

/**
 * Calculate how many days ago a date string was. Returns 0 if today or future.
 */
export function getDaysAgo(dateString?: string): number {
  if (!dateString) return 0;
  const dateOnly = dateString.includes('T') ? dateString.split('T')[0] : dateString;
  const diff = getDaysDifferenceFromToday(dateOnly);
  return diff < 0 ? Math.abs(diff) : 0;
}
