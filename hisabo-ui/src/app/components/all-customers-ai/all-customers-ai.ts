
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MarkdownComponent } from 'ngx-markdown';

import {
  AllCustomersAIService,
  AllCustomersAIInsights
} from '../../services/all-customers-ai';

@Component({
  selector: 'app-all-customers-ai',
  standalone: true,
  imports: [CommonModule, MarkdownComponent],
  templateUrl: './all-customers-ai.html',
  styleUrl: './all-customers-ai.css'
})
export class AllCustomersAi implements OnInit {

  insights: AllCustomersAIInsights | null = null;
  loading = false;
  errorMessage = '';

  constructor(
    private aiService: AllCustomersAIService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadInsights();
  }

  loadInsights(): void {
    this.loading = true;
    this.errorMessage = '';

    this.aiService.getAllCustomerInsights().subscribe({
      next: (data) => {
        this.insights = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('All Customer AI Error:', error);
        this.errorMessage = 'Unable to generate all-customer analysis.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }
}
