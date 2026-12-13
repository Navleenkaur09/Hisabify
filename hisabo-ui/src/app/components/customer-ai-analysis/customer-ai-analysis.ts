
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MarkdownComponent } from 'ngx-markdown';

import { CustomerService } from '../../services/customer';
import { Customer } from '../../services/customer';
import {
  CustomerAIInsightsService,
  CustomerAIInsights
} from '../../services/customer-ai-insights';

@Component({
  selector: 'app-customer-ai-analysis',
  standalone: true,
  imports: [CommonModule, FormsModule, MarkdownComponent],
  templateUrl: './customer-ai-analysis.html',
  styleUrl: './customer-ai-analysis.css'
})
export class CustomerAiAnalysis implements OnInit {

  customers: Customer[] = [];
  selectedCustomerId: number = 0;

  insights: CustomerAIInsights | null = null;

  loadingCustomers = false;
  loadingInsights = false;

  errorMessage = '';

  constructor(
    private customerService: CustomerService,
    private customerAIService: CustomerAIInsightsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loadingCustomers = true;

    this.customerService.getCustomers().subscribe({
      next: (data) => {
        this.customers = data;
        this.loadingCustomers = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error(error);
        this.errorMessage = 'Unable to load customers.';
        this.loadingCustomers = false;
        this.cdr.detectChanges();
      }
    });
  }

  analyzeCustomer(): void {

    if (!this.selectedCustomerId) {
      this.errorMessage = 'Please select a customer.';
      return;
    }

    this.loadingInsights = true;
    this.errorMessage = '';
    this.insights = null;

    this.customerAIService
      .getCustomerInsights(this.selectedCustomerId)
      .subscribe({
        next: (data) => {
          this.insights = data;
          this.loadingInsights = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error(error);
          this.errorMessage = 'Unable to generate customer analysis.';
          this.loadingInsights = false;
          this.cdr.detectChanges();
        }
      });
  }
}
