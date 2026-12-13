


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

  loading = true;
  saving = false;

  errorMessage = '';
  successMessage = '';

  showForm = false;
  editingTransactionId: number | null = null;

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

  loadCustomers(): void {
    this.customerService.getCustomers().subscribe({
      next: (data) => {
        this.customers = data;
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

    this.showForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

editTransaction(transaction: Transaction): void {
  alert('EDIT BUTTON CLICKED');

  this.editingTransactionId = transaction.transactionId!;

  this.newTransaction = {
    customerId: transaction.customerId,
    itemName: transaction.itemName,
    amount: transaction.amount,
    type: transaction.type,
    transactionDate: transaction.transactionDate
  };

  this.showForm = true;

  console.log('Show Form:', this.showForm);
console.log('Editing ID:', this.editingTransactionId);
console.log('Transaction:', this.newTransaction);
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

  deleteTransaction(id: number): void {

    const confirmed = confirm(
      'Are you sure you want to delete this transaction?'
    );

    if (!confirmed) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.transactionService.deleteTransaction(id).subscribe({

      next: () => {

        this.successMessage = 'Transaction deleted successfully!';

        this.loadTransactions();

        if (this.selectedCustomerId > 0) {
          this.loadCustomerTransactions();
        }

        this.cdr.detectChanges();
      },

      error: (error) => {

        console.error('Error deleting transaction:', error);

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

          this.errorMessage =
            'Unable to load customer transactions.';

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
