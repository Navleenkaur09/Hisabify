import { Transaction } from '../services/transaction';

export type UdharStatus = 'paid' | 'partial' | 'unpaid';

/**
 * Computes the effective paid amount per Credit transaction ID.
 * Starts from explicit backend `paidAmount`, then allocates any unlinked
 * customer payments chronologically across remaining unpaid credits.
 */
export function buildUdharPaidMap(transactions: Transaction[]): Map<number, number> {
  const paidMap = new Map<number, number>();
  const creditsByCustomer = new Map<number, Transaction[]>();
  const unlinkedPaymentsByCustomer = new Map<number, number>();

  for (const t of transactions) {
    if (t.type.toLowerCase() === 'credit' && t.transactionId !== undefined) {
      const explicitPaid = Math.min(t.amount, Math.max(0, t.paidAmount ?? 0));
      paidMap.set(t.transactionId, explicitPaid);

      const list = creditsByCustomer.get(t.customerId) ?? [];
      list.push(t);
      creditsByCustomer.set(t.customerId, list);
    } else if (t.type.toLowerCase() === 'payment' && !t.linkedCreditTransactionId) {
      const prev = unlinkedPaymentsByCustomer.get(t.customerId) ?? 0;
      unlinkedPaymentsByCustomer.set(t.customerId, prev + t.amount);
    }
  }

  for (const [customerId, credits] of creditsByCustomer.entries()) {
    let availablePool = unlinkedPaymentsByCustomer.get(customerId) ?? 0;
    if (availablePool <= 0) continue;

    const sorted = [...credits].sort(
      (a, b) =>
        new Date(a.transactionDate || '').getTime() -
        new Date(b.transactionDate || '').getTime()
    );

    for (const credit of sorted) {
      if (availablePool <= 0) break;
      const id = credit.transactionId!;
      const alreadyPaid = paidMap.get(id) ?? 0;
      const remaining = Math.max(0, credit.amount - alreadyPaid);
      if (remaining <= 0) continue;

      const applied = Math.min(remaining, availablePool);
      paidMap.set(id, alreadyPaid + applied);
      availablePool -= applied;
    }
  }

  return paidMap;
}

export function extractApiError(error: any, fallback: string): string {
  if (!error) return fallback;
  if (typeof error.error === 'string' && error.error.trim()) {
    return error.error;
  }
  if (error.error?.errors && typeof error.error.errors === 'object') {
    const messages = Object.values(error.error.errors).flat().filter(Boolean);
    if (messages.length > 0) {
      return messages.join(' ');
    }
  }
  if (error.error?.message) {
    return error.error.message;
  }
  if (error.status === 401) {
    return 'Your session has expired. Please sign in again.';
  }
  if (error.status === 0) {
    return 'Unable to reach the server. Please check your connection.';
  }
  return fallback;
}
