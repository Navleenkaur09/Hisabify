import { Component, OnInit, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  Transaction,
  TransactionService
} from '../../services/transaction';

import {
  Customer,
  CustomerService
} from '../../services/customer';

import {
  buildUdharPaidMap,
  extractApiError,
  UdharStatus
} from '../../utils/ledger';

@Component({
  selector: 'app-transactions',
  imports: [CommonModule, FormsModule],
  templateUrl: './transactions.html',
  styleUrl: './transactions.css',
})
export class Transactions implements OnInit {

  transactions: Transaction[] = [];
  customers: Customer[] = [];
  private customerMap = new Map<number, string>();
  private udharPaidMap = new Map<number, number>();

  loading = true;
  saving = false;

  errorMessage = '';
  successMessage = '';

  showForm = false;
  editingTransactionId: number | null = null;
  editingTransactionRef: Transaction | null = null;

  // Settle / Pay Udhar modal state
  payingTransaction: Transaction | null = null;
  payAmount = 0;
  payNote = '';
  payError = '';
  payingSaving = false;

  transactionIdToDelete: number | null = null;
  deleting = false;

  searchTerm = '';
  typeFilter: 'All' | 'Credit' | 'Payment' = 'All';

  totalCredit = 0;
  totalPayments = 0;
  outstandingBalance = 0;

  selectedCustomerId: number = 0;

  customerCredit = 0;
  customerPayments = 0;
  customerBalance = 0;

  customerTransactions: Transaction[] = [];

  newTransaction: Transaction = {
    customerId: 0,
    itemName: '',
    amount: 0,
    type: 'Credit'
  };

  constructor(
    private transactionService: TransactionService,
    private customerService: CustomerService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadTransactions();
    this.loadCustomers();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.transactionIdToDelete !== null) {
      this.cancelDelete();
    } else if (this.payingTransaction) {
      this.closePayModal();
    } else if (this.showForm) {
      this.cancelForm();
    }
  }

  dismissSuccess(): void {
    this.successMessage = '';
    this.cdr.detectChanges();
  }

  dismissError(): void {
    this.errorMessage = '';
    this.cdr.detectChanges();
  }

  get filteredTransactions(): Transaction[] {
    const q = this.searchTerm.trim().toLowerCase();

    return this.transactions.filter(t => {
      const matchesType =
        this.typeFilter === 'All' ||
        t.type.toLowerCase() === this.typeFilter.toLowerCase();

      if (!matchesType) return false;
      if (!q) return true;

      const customerName = this.getCustomerName(t.customerId).toLowerCase();
      return (
        customerName.includes(q) ||
        t.itemName.toLowerCase().includes(q) ||
        String(t.transactionId || '').includes(q)
      );
    });
  }

  getCustomerName(customerId: number): string {
    return this.customerMap.get(customerId) || `Customer #${customerId}`;
  }

  getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (parts[0] || 'C').slice(0, 2).toUpperCase();
  }

  getPaidAmount(transaction: Transaction): number {
    if (transaction.type.toLowerCase() !== 'credit' || !transaction.transactionId) {
      return 0;
    }
    return this.udharPaidMap.get(transaction.transactionId) ?? (transaction.paidAmount ?? 0);
  }

  getRemainingUdhar(transaction: Transaction): number {
    if (transaction.type.toLowerCase() !== 'credit') return 0;
    return Math.max(0, +(transaction.amount - this.getPaidAmount(transaction)).toFixed(2));
  }

  getUdharStatus(transaction: Transaction): UdharStatus {
    const paid = this.getPaidAmount(transaction);
    if (paid >= transaction.amount - 0.005) return 'paid';
    if (paid > 0) return 'partial';
    return 'unpaid';
  }

  loadCustomers(): void {
    this.customerService.getCustomers().subscribe({
      next: (data) => {
        this.customers = data;
        this.customerMap.clear();
        for (const c of data) {
          if (c.customerId !== undefined) {
            this.customerMap.set(c.customerId, c.name);
          }
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading customers:', error);
        this.errorMessage = extractApiError(error, 'Unable to load customers.');
        this.cdr.detectChanges();
      }
    });
  }

  loadTransactions(): void {
    this.loading = true;

    this.transactionService.getTransactions().subscribe({
      next: (data: Transaction[]) => {
        this.transactions = data;
        this.udharPaidMap = buildUdharPaidMap(data);
        this.calculateTotals(data);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading transactions:', error);
        this.errorMessage = extractApiError(error, 'Unable to load transactions.');
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  calculateTotals(data: Transaction[]): void {
    this.totalCredit = data
      .filter(t => t.type.toLowerCase() === 'credit')
      .reduce((sum, t) => sum + t.amount, 0);

    this.totalPayments = data
      .filter(t => t.type.toLowerCase() === 'payment')
      .reduce((sum, t) => sum + t.amount, 0);

    this.outstandingBalance =
      this.totalCredit - this.totalPayments;
  }

  openAddForm(): void {
    this.editingTransactionId = null;
    this.editingTransactionRef = null;
    this.resetForm();

    if (this.selectedCustomerId > 0) {
      this.newTransaction.customerId = Number(this.selectedCustomerId);
    }

    this.showForm = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.detectChanges();
  }

  editTransaction(transaction: Transaction): void {
    this.editingTransactionId = transaction.transactionId!;
    this.editingTransactionRef = transaction;

    this.newTransaction = {
      customerId: transaction.customerId,
      itemName: transaction.itemName,
      amount: transaction.amount,
      type: transaction.type,
      transactionDate: transaction.transactionDate
    };

    this.showForm = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.detectChanges();
  }

  openPayModal(transaction: Transaction): void {
    const remaining = this.getRemainingUdhar(transaction);
    if (remaining <= 0) return;

    this.showForm = false;
    this.payingTransaction = transaction;
    this.payAmount = remaining;
    this.payNote = `Payment for ${transaction.itemName}`;
    this.payError = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.detectChanges();
  }

  closePayModal(): void {
    this.payingTransaction = null;
    this.payAmount = 0;
    this.payNote = '';
    this.payError = '';
    this.cdr.detectChanges();
  }

  submitUdharPayment(): void {
    if (!this.payingTransaction?.transactionId) return;

    const remaining = this.getRemainingUdhar(this.payingTransaction);
    const amount = Number(this.payAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      this.payError = 'Please enter a valid payment amount greater than 0.';
      this.cdr.detectChanges();
      return;
    }

    if (amount > remaining + 0.001) {
      this.payError = `Payment cannot exceed remaining udhar of ₹${remaining.toFixed(2)}.`;
      this.cdr.detectChanges();
      return;
    }

    this.payingSaving = true;
    this.payError = '';

    this.transactionService
      .payUdhar(this.payingTransaction.transactionId, amount, (this.payNote || '').trim())
      .subscribe({
        next: () => {
          const customerName = this.getCustomerName(this.payingTransaction!.customerId);
          this.payingSaving = false;
          this.closePayModal();
          this.successMessage = `Payment recorded! ${customerName}'s udhar ledger is updated.`;

          this.loadTransactions();
          if (this.selectedCustomerId > 0) {
            this.loadCustomerTransactions();
          }
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error recording udhar payment:', error);
          this.payingSaving = false;
          this.payError = extractApiError(error, 'Unable to record payment for this udhar.');
          this.cdr.detectChanges();
        }
      });
  }

  addTransaction(): void {
    const customerId = Number(this.newTransaction.customerId);
    const itemName = (this.newTransaction.itemName || '').trim();
    const amount = Number(this.newTransaction.amount);
    const type = (this.newTransaction.type || 'Credit').trim();

    if (
      !Number.isFinite(customerId) ||
      customerId <= 0 ||
      !itemName ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      this.errorMessage = 'Please select a customer and enter a valid item and amount.';
      this.cdr.detectChanges();
      return;
    }

    const payload: Transaction = {
      customerId,
      itemName,
      amount,
      type
    };

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const isEditing = this.editingTransactionId !== null;

    const request = isEditing
      ? this.transactionService.updateTransaction(
          this.editingTransactionId!,
          payload
        )
      : this.transactionService.addTransaction(payload);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.showForm = false;

        this.successMessage = isEditing
          ? 'Transaction updated successfully!'
          : 'Transaction added successfully!';

        this.editingTransactionId = null;
        this.editingTransactionRef = null;
        this.resetForm();

        this.loadTransactions();

        if (this.selectedCustomerId > 0) {
          this.loadCustomerTransactions();
        }

        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error saving transaction:', error);
        this.saving = false;

        this.errorMessage = extractApiError(
          error,
          isEditing ? 'Unable to update transaction.' : 'Unable to add transaction.'
        );

        this.cdr.detectChanges();
      }
    });
  }

  confirmDelete(id: number): void {
    this.transactionIdToDelete = id;
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.detectChanges();
  }

  cancelDelete(): void {
    this.transactionIdToDelete = null;
    this.cdr.detectChanges();
  }

  executeDelete(): void {
    if (this.transactionIdToDelete === null) return;

    this.deleting = true;

    this.transactionService.deleteTransaction(this.transactionIdToDelete).subscribe({
      next: () => {
        this.deleting = false;
        this.transactionIdToDelete = null;
        this.successMessage = 'Transaction deleted successfully!';

        this.loadTransactions();

        if (this.selectedCustomerId > 0) {
          this.loadCustomerTransactions();
        }

        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error deleting transaction:', error);
        this.deleting = false;
        this.transactionIdToDelete = null;
        this.errorMessage = extractApiError(error, 'Unable to delete transaction.');
        this.cdr.detectChanges();
      }
    });
  }

  loadCustomerTransactions(): void {
    if (this.selectedCustomerId <= 0) {
      this.customerTransactions = [];
      this.customerCredit = 0;
      this.customerPayments = 0;
      this.customerBalance = 0;
      return;
    }

    this.transactionService
      .getTransactionsByCustomer(this.selectedCustomerId)
      .subscribe({
        next: (data) => {
          this.customerTransactions = data;

          this.customerCredit = data
            .filter(t => t.type.toLowerCase() === 'credit')
            .reduce((sum, t) => sum + t.amount, 0);

          this.customerPayments = data
            .filter(t => t.type.toLowerCase() === 'payment')
            .reduce((sum, t) => sum + t.amount, 0);

          this.customerBalance =
            this.customerCredit - this.customerPayments;

          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error loading customer transactions:', error);
          this.errorMessage = extractApiError(error, 'Unable to load customer transactions.');
          this.cdr.detectChanges();
        }
      });
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingTransactionRef = null;
    this.resetForm();
    this.cdr.detectChanges();
  }

  resetForm(): void {
    this.newTransaction = {
      customerId: 0,
      itemName: '',
      amount: 0,
      type: 'Credit'
    };

    this.editingTransactionId = null;
  }
}
