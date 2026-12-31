import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDueReceiptRows,
  formatShortDueDate,
  getAllDuesSummary,
  getCustomerDueTotals,
} from './duesMath.ts';
import type { DueCustomer, DueEntry } from '../types.ts';

const sampleEntries: DueEntry[] = [
  { id: 'e2', type: 'paid', amount: 200, note: 'নগদ জমা', date: '2026-12-22', createdAt: '2026-12-22T10:00:00Z' },
  { id: 'e1', type: 'due', amount: 500, note: 'চাল ও তেল', date: '2026-12-20', createdAt: '2026-12-20T09:00:00Z' },
  { id: 'e3', type: 'due', amount: 150, note: 'ডিম ও দুধ', date: '2026-12-25', createdAt: '2026-12-25T15:00:00Z' },
];

test('getCustomerDueTotals computes due, paid, and remaining balance accurately', () => {
  const totals = getCustomerDueTotals(sampleEntries);
  assert.deepEqual(totals, { totalDue: 650, totalPaid: 200, balance: 450 });
});

test('buildDueReceiptRows sorts chronologically and calculates running balance', () => {
  const rows = buildDueReceiptRows(sampleEntries);
  assert.equal(rows[0].id, 'e1');
  assert.equal(rows[0].runningBalance, 500);
  assert.equal(rows[1].id, 'e2');
  assert.equal(rows[1].runningBalance, 300);
  assert.equal(rows[2].id, 'e3');
  assert.equal(rows[2].runningBalance, 450);
});

test('getAllDuesSummary aggregates outstanding balances across customers', () => {
  const customers: DueCustomer[] = [
    {
      id: 'c1',
      name: 'রহিম',
      phone: '01711111111',
      entries: sampleEntries, // balance 450
      createdAt: '2026-12-20T09:00:00Z',
      updatedAt: '2026-12-25T15:00:00Z',
    },
    {
      id: 'c2',
      name: 'করিম',
      phone: '01822222222',
      entries: [
        { id: 'x1', type: 'due', amount: 300, note: 'বাজার', date: '2026-12-21', createdAt: '2026-12-21T09:00:00Z' },
        { id: 'x2', type: 'paid', amount: 300, note: 'পরিশোধ', date: '2026-12-23', createdAt: '2026-12-23T09:00:00Z' },
      ],
      createdAt: '2026-12-21T09:00:00Z',
      updatedAt: '2026-12-23T09:00:00Z',
    },
  ];
  const summary = getAllDuesSummary(customers);
  assert.equal(summary.totalBalance, 450);
  assert.equal(summary.totalDue, 950);
  assert.equal(summary.totalPaid, 500);
  assert.equal(summary.dueCustomerCount, 1);
  assert.equal(summary.totalCustomers, 2);
});

test('formatShortDueDate converts YYYY-MM-DD to DD/MM/YYYY', () => {
  assert.equal(formatShortDueDate('2026-12-30'), '30/12/2026');
  assert.equal(formatShortDueDate(''), '-');
});
