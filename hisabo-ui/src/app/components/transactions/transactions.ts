import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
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

  loading = true;
  saving = false;

  errorMessage = '';
  successMessage = '';

  showForm = false;
  editingTransactionId: number | null = null;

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
        this.errorMessage = 'Unable to load customers.';
        this.cdr.detectChanges();
      }
    });
  }

  loadTransactions(): void {
    this.loading = true;

    this.transactionService.getTransactions().subscribe({
      next: (data: Transaction[]) => {
        this.transactions = data;
        this.calculateTotals(data);
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading transactions:', error);
        this.errorMessage = 'Unable to load transactions.';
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
    this.resetForm();

    if (this.selectedCustomerId > 0) {
      this.newTransaction.customerId = this.selectedCustomerId;
    }

    this.showForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  editTransaction(transaction: Transaction): void {
    this.editingTransactionId = transaction.transactionId!;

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

  addTransaction(): void {
    if (
      this.newTransaction.customerId <= 0 ||
      !this.newTransaction.itemName.trim() ||
      this.newTransaction.amount <= 0 ||
      !Number.isFinite(this.newTransaction.amount)
    ) {
      this.errorMessage = 'Please enter all valid transaction details.';
      return;
    }

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const isEditing = this.editingTransactionId !== null;

    const request = isEditing
      ? this.transactionService.updateTransaction(
          this.editingTransactionId!,
          this.newTransaction
        )
      : this.transactionService.addTransaction(this.newTransaction);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.showForm = false;

        this.successMessage = isEditing
          ? 'Transaction updated successfully!'
          : 'Transaction added successfully!';

        this.editingTransactionId = null;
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

        this.errorMessage =
          error.error?.message ||
          (isEditing
            ? 'Unable to update transaction.'
            : 'Unable to add transaction.');

        this.cdr.detectChanges();
      }
    });
  }

  confirmDelete(id: number): void {
    this.transactionIdToDelete = id;
    this.errorMessage = '';
    this.successMessage = '';
  }

  cancelDelete(): void {
    this.transactionIdToDelete = null;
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
        this.errorMessage =
          error.error?.message ||
          'Unable to delete transaction.';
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
          this.errorMessage = 'Unable to load customer transactions.';
          this.cdr.detectChanges();
        }
      });
  }

  cancelForm(): void {
    this.showForm = false;
    this.resetForm();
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
