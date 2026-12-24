import { LedgerEntry } from '@/types/database';

export type LedgerEntryWithBalance = LedgerEntry & { running_balance: number };

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export function getIndianFYCode(dateStr?: string): string {
  const d = dateStr ? new Date(dateStr.slice(0, 10) + 'T00:00:00') : new Date();
  const year = Number.isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  const month = Number.isNaN(d.getTime()) ? new Date().getMonth() + 1 : d.getMonth() + 1;
  const startYear = month >= 4 ? year : year - 1;
  return `${startYear}-${String(startYear + 1).slice(-2)}`;
}

export function getFYDateRange(fyCode: string): { fromDate: string; toDate: string; label: string } {
  const startYear = Number(fyCode.split('-')[0]) || new Date().getFullYear();
  return {
    fromDate: `${startYear}-04-01`,
    toDate: `${startYear + 1}-03-31`,
    label: `FY ${fyCode}`,
  };
}

export function getFYMonths(fyCode: string): { value: string; label: string; fromDate: string; toDate: string }[] {
  const startYear = Number(fyCode.split('-')[0]) || new Date().getFullYear();
  const months: { value: string; label: string; fromDate: string; toDate: string }[] = [];
  for (let i = 0; i < 12; i += 1) {
    const m = ((3 + i) % 12) + 1; // 4..12, 1..3
    const y = m >= 4 ? startYear : startYear + 1;
    const mm = String(m).padStart(2, '0');
    const lastDay = new Date(y, m, 0).getDate();
    months.push({
      value: `${y}-${mm}`,
      label: `${MONTH_NAMES[m - 1]} ${y}`,
      fromDate: `${y}-${mm}-01`,
      toDate: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
    });
  }
  return months;
}

export function listAvailableFYs(dates: string[]): string[] {
  const set = new Set<string>([getIndianFYCode()]);
  for (const dt of dates) {
    if (dt) set.add(getIndianFYCode(dt));
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function computePeriodLedgerWithOpeningBalance(
  allEntries: LedgerEntry[],
  fromDate: string,
  toDate: string
): {
  openingBalance: number;
  entries: LedgerEntryWithBalance[];
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
} {
  const sorted = [...allEntries].sort(
    (a, b) => a.entry_date.localeCompare(b.entry_date) || a.created_at.localeCompare(b.created_at)
  );

  let openingBalance = 0;
  const periodRaw: LedgerEntry[] = [];

  for (const e of sorted) {
    const d = e.entry_date.slice(0, 10);
    if (fromDate && d < fromDate) {
      openingBalance = Math.round((openingBalance + e.debit - e.credit) * 100) / 100;
    } else if ((!fromDate || d >= fromDate) && (!toDate || d <= toDate)) {
      periodRaw.push(e);
    }
  }

  let running = openingBalance;
  let totalDebit = 0;
  let totalCredit = 0;
  const entries: LedgerEntryWithBalance[] = periodRaw.map((e) => {
    totalDebit = Math.round((totalDebit + e.debit) * 100) / 100;
    totalCredit = Math.round((totalCredit + e.credit) * 100) / 100;
    running = Math.round((running + e.debit - e.credit) * 100) / 100;
    return { ...e, running_balance: running };
  });

  return {
    openingBalance,
    entries,
    totalDebit,
    totalCredit,
    closingBalance: running,
  };
}
