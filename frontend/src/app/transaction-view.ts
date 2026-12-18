import type { Transaction } from './transaction';

export type SortKey = keyof Transaction;
export interface Sort {
  key: SortKey;
  direction: 'asc' | 'desc';
}

/** Matches account holder name, account number and status. */
export function searchTransactions(transactions: Transaction[], query: string): Transaction[] {
  const term = query.trim().toLowerCase();
  if (!term) {
    return transactions;
  }
  return transactions.filter((t) =>
    [t.accountHolderName, t.accountNumber, t.status].some((v) => v.toLowerCase().includes(term)),
  );
}

export function sortTransactions(transactions: Transaction[], sort: Sort): Transaction[] {
  const sign = sort.direction === 'asc' ? 1 : -1;
  return [...transactions].sort((a, b) => {
    const x = a[sort.key];
    const y = b[sort.key];
    const order =
      typeof x === 'number' && typeof y === 'number'
        ? x - y
        : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' });
    return order * sign;
  });
}
