import type { DueCustomer, DueEntry } from '../types';

export interface CustomerDueTotals {
  totalDue: number;
  totalPaid: number;
  balance: number;
}

export interface DueLedgerSummary {
  totalBalance: number;
  totalDue: number;
  totalPaid: number;
  dueCustomerCount: number;
  totalCustomers: number;
}

export interface DueReceiptRow extends DueEntry {
  runningBalance: number;
}

export function getCustomerDueTotals(entries: DueEntry[]): CustomerDueTotals {
  let totalDue = 0;
  let totalPaid = 0;
  for (const e of entries) {
    const amt = Math.max(0, Number(e.amount) || 0);
    if (e.type === 'due') totalDue += amt;
    else if (e.type === 'paid') totalPaid += amt;
  }
  return {
    totalDue: Math.round(totalDue * 100) / 100,
    totalPaid: Math.round(totalPaid * 100) / 100,
    balance: Math.round((totalDue - totalPaid) * 100) / 100,
  };
}

export function getAllDuesSummary(customers: DueCustomer[]): DueLedgerSummary {
  let totalDue = 0;
  let totalPaid = 0;
  let totalBalance = 0;
  let dueCustomerCount = 0;

  for (const c of customers) {
    const t = getCustomerDueTotals(c.entries ?? []);
    totalDue += t.totalDue;
    totalPaid += t.totalPaid;
    if (t.balance > 0) {
      totalBalance += t.balance;
      dueCustomerCount += 1;
    }
  }

  return {
    totalBalance: Math.round(totalBalance * 100) / 100,
    totalDue: Math.round(totalDue * 100) / 100,
    totalPaid: Math.round(totalPaid * 100) / 100,
    dueCustomerCount,
    totalCustomers: customers.length,
  };
}

/**
 * Returns entries sorted chronologically (oldest -> newest) with running balance calculated.
 */
export function buildDueReceiptRows(entries: DueEntry[]): DueReceiptRow[] {
  const sorted = [...entries].sort((a, b) => {
    const byDate = (a.date || '').localeCompare(b.date || '');
    if (byDate !== 0) return byDate;
    return (a.createdAt || '').localeCompare(b.createdAt || '');
  });

  let running = 0;
  return sorted.map((entry) => {
    const amt = Math.max(0, Number(entry.amount) || 0);
    running = entry.type === 'due' ? running + amt : running - amt;
    return {
      ...entry,
      runningBalance: Math.round(running * 100) / 100,
    };
  });
}

export function formatShortDueDate(isoDate?: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
