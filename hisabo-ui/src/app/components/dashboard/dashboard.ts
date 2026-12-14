import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import {
  Customer,
  CustomerService
} from '../../services/customer';

import {
  Transaction,
  TransactionService
} from '../../services/transaction';

import { buildUdharPaidMap, UdharStatus } from '../../utils/ledger';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {

  customers: Customer[] = [];
  transactions: Transaction[] = [];
  private customerMap = new Map<number, string>();
  private udharPaidMap = new Map<number, number>();

  totalCustomers = 0;
  totalCredit = 0;
  totalPayments = 0;
  outstandingBalance = 0;

  recentTransactions: Transaction[] = [];

  loading = true;
  errorMessage = '';

  constructor(
    private customerService: CustomerService,
    private transactionService: TransactionService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  get greeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  get collectionRate(): number {
    if (this.totalCredit <= 0) return 0;
    return Math.min(100, Math.round((this.totalPayments / this.totalCredit) * 100));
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

  getUdharStatus(transaction: Transaction): UdharStatus {
    if (transaction.type.toLowerCase() !== 'credit' || !transaction.transactionId) {
      return 'unpaid';
    }
    const paid = this.udharPaidMap.get(transaction.transactionId) ?? (transaction.paidAmount ?? 0);
    if (paid >= transaction.amount - 0.005) return 'paid';
    if (paid > 0) return 'partial';
    return 'unpaid';
  }

  loadDashboardData(): void {
    this.loading = true;
    this.errorMessage = '';

    this.customerService.getCustomers().subscribe({
      next: (data: Customer[]) => {
        this.customers = data;
        this.totalCustomers = data.length;
        this.customerMap.clear();
        for (const c of data) {
          if (c.customerId !== undefined) {
            this.customerMap.set(c.customerId, c.name);
          }
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Customer loading error:', error);
        this.errorMessage = 'Unable to load customer data.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });

    this.transactionService.getTransactions().subscribe({
      next: (data: Transaction[]) => {
        this.transactions = data;
        this.udharPaidMap = buildUdharPaidMap(data);

        this.totalCredit = data
          .filter(t => t.type.toLowerCase() === 'credit')
          .reduce((sum, t) => sum + t.amount, 0);

        this.totalPayments = data
          .filter(t => t.type.toLowerCase() === 'payment')
          .reduce((sum, t) => sum + t.amount, 0);

        this.outstandingBalance =
          this.totalCredit - this.totalPayments;

        this.recentTransactions = [...data]
          .sort((a, b) =>
            new Date(b.transactionDate || '').getTime() -
            new Date(a.transactionDate || '').getTime()
          )
          .slice(0, 6);

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Transaction loading error:', error);
        this.errorMessage = 'Unable to load transaction data.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }
}
