
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AIInsightsService, AIInsights } from '../../services/ai-insights';
import { MarkdownComponent } from 'ngx-markdown';

@Component({
  selector: 'app-ai-insights',
  standalone: true,
  imports: [CommonModule, MarkdownComponent],
  templateUrl: './ai-insights.html',
  styleUrl: './ai-insights.css'
})
export class AiInsights implements OnInit {

  insights: AIInsights | null = null;
  loading = true;
  errorMessage = '';

  constructor(
    private aiInsightsService: AIInsightsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadInsights();
  }

  loadInsights(): void {
    this.loading = true;
    this.errorMessage = '';

    this.aiInsightsService.getBusinessSummary().subscribe({
      next: (data) => {
        this.insights = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('AI Insights Error:', error);
        this.errorMessage = 'Unable to generate AI insights. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }
}
